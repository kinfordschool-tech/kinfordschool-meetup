-- Migration 005: Settings table for dynamic ticket pricing
-- RLS enabled with no public policies; access granted only to service_role.

create table if not exists public.settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

alter table public.settings enable row level security;

revoke all on table public.settings from public, anon, authenticated;
grant all on table public.settings to service_role;

insert into public.settings (key, value)
values
  ('ticket_price', '199'),
  ('regular_price', '399')
on conflict (key) do nothing;
