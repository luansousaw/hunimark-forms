-- Hunimark Forms: schema inicial.
-- RLS ligado e sem policies: só a service role (servidor) acessa os dados.

create extension if not exists pgcrypto;
create extension if not exists unaccent;

create table members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null unique,
  groups text[] not null default '{}',
  status text not null default 'active' check (status in ('active', 'inactive')),
  personal_token text not null unique default encode(gen_random_bytes(12), 'hex'),
  last_synced_at timestamptz,
  created_at timestamptz not null default now()
);

create table events (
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

create table responses (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  member_id uuid references members(id),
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
create index responses_event_idx on responses(event_id);
-- um convidado por telefone por evento
create unique index responses_guest_uniq on responses(event_id, guest_phone) where member_id is null;

create table identify_attempts (
  id bigserial primary key,
  key text not null,
  at timestamptz not null default now()
);
create index identify_attempts_key_at on identify_attempts(key, at);

alter table members enable row level security;
alter table events enable row level security;
alter table responses enable row level security;
alter table identify_attempts enable row level security;

-- busca de membros sem acento (usada pela rota pública, que só devolve id, nome e grupos)
create or replace function search_members(q text)
returns table (id uuid, name text, groups text[])
language sql stable
set search_path = public
as $$
  select m.id, m.name, m.groups
  from members m
  where m.status = 'active'
    and unaccent(lower(m.name)) like '%' || unaccent(lower(q)) || '%'
  order by m.name
  limit 10
$$;
revoke execute on function search_members(text) from public, anon, authenticated;

insert into storage.buckets (id, name, public)
values ('covers', 'covers', true)
on conflict (id) do nothing;
