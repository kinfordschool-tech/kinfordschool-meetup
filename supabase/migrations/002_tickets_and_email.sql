-- Run this if you already applied 001_init.sql
create sequence if not exists public.ticket_seq start 1;

alter table public.registrations
  add column if not exists ticket_id text unique,
  add column if not exists email_sent_at timestamptz;

create index if not exists idx_registrations_phone_status
  on public.registrations (phone, payment_status);
