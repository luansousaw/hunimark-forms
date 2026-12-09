-- Hunimark Forms: schema inicial.
-- RLS ligado e sem policies: só a service role (servidor) acessa os dados.

-- Tabelas com prefixo hm_ (Hunimark) para conviver com outros sistemas no mesmo projeto Supabase.
create extension if not exists pgcrypto with schema extensions;
create extension if not exists unaccent with schema extensions;

create table hm_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null unique,
  groups text[] not null default '{}',
  status text not null default 'active' check (status in ('active', 'inactive')),
  personal_token text not null unique default encode(extensions.gen_random_bytes(12), 'hex'),
  last_synced_at timestamptz,
  created_at timestamptz not null default now()
);

create table hm_events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  starts_at timestamptz not null,
  location text not null default '',
  cover_url text,
  status text not null default 'draft' check (status in ('draft', 'open', 'closed')),
  closes_at timestamptz,
  fields jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create table hm_responses (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references hm_events(id) on delete cascade,
  member_id uuid references hm_members(id),
  guest_name text,
  guest_phone text,
  answers jsonb not null default '{}',
  total_cents int not null default 0,
  paid boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, member_id),
  check (member_id is not null or (guest_name is not null and guest_phone is not null))
);
create index hm_responses_event_idx on hm_responses(event_id);
-- um convidado por telefone por evento
create unique index hm_responses_guest_uniq on hm_responses(event_id, guest_phone) where member_id is null;

create table hm_identify_attempts (
  id bigserial primary key,
  key text not null,
  at timestamptz not null default now()
);
create index hm_identify_attempts_key_at on hm_identify_attempts(key, at);

alter table hm_members enable row level security;
alter table hm_events enable row level security;
alter table hm_responses enable row level security;
alter table hm_identify_attempts enable row level security;

-- busca de membros sem acento (usada pela rota pública, que só devolve id, nome e grupos)
create or replace function hm_search_members(q text)
returns table (id uuid, name text, groups text[])
language sql stable
set search_path = public
as $$
  select m.id, m.name, m.groups
  from hm_members m
  where m.status = 'active'
    and extensions.unaccent(lower(m.name)) like '%' || extensions.unaccent(lower(q)) || '%'
  order by m.name
  limit 10
$$;
revoke execute on function hm_search_members(text) from public, anon, authenticated;
grant execute on function hm_search_members(text) to service_role;

insert into storage.buckets (id, name, public)
values ('hm-covers', 'hm-covers', true)
on conflict (id) do nothing;
