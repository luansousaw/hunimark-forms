-- Identificação por nome e sobrenome (sem login nem dígitos do celular).
-- Telefone passa a ser opcional (só serve para o botão de WhatsApp).
alter table hm_members alter column phone drop not null;

-- Resposta: o que a pessoa digitou, e chave normalizada para quem não foi encontrado na lista de membros.
alter table hm_responses add column if not exists typed_name text;
alter table hm_responses add column if not exists guest_name_key text;

alter table hm_responses drop constraint if exists hm_responses_check;
alter table hm_responses add constraint hm_responses_who_check check (member_id is not null or guest_name is not null);

-- Uma resposta "sem correspondência" por nome por evento (responder de novo atualiza).
drop index if exists hm_responses_guest_uniq;
create unique index if not exists hm_responses_guest_uniq on hm_responses(event_id, guest_name_key) where member_id is null;

-- A busca pública de nomes deixou de existir (a página não lista mais membros).
drop function if exists hm_search_members(text);
