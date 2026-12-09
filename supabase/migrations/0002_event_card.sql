-- Cartão do evento no topo do formulário: subtítulo e texto de valor opcionais.
alter table hm_events add column if not exists subtitle text not null default '';
alter table hm_events add column if not exists price_label text not null default '';
