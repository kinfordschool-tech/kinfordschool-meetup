-- Coffee Meetup Calicut (Organised by Kinford School of Guidance)
-- Supabase Schema, Ticket Sequence & Atomic Seat Reservation Functions

create extension if not exists pgcrypto;

create sequence if not exists public.ticket_seq start 1;

create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  full_name text not null,
  phone text not null,
  email text not null,
  age integer not null check (age >= 16 and age <= 99),
  occupation text not null,
  source text not null,
  amount integer not null check (amount > 0),
  price_tier text not null check (price_tier in ('early_bird', 'regular')),
  cashfree_order_id text unique not null,
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'expired')),
  paid_at timestamptz,
  expires_at timestamptz not null,
  ticket_id text unique,
  email_sent_at timestamptz
);

create index if not exists idx_registrations_status_expires
  on public.registrations (payment_status, expires_at);

create index if not exists idx_registrations_created_at
  on public.registrations (created_at desc);

create index if not exists idx_registrations_phone_status
  on public.registrations (phone, payment_status);

-- Enable RLS with NO public policies.
-- All reads/writes must go through server routes using SUPABASE_SERVICE_ROLE_KEY.
alter table public.registrations enable row level security;

-- Helper: expire stale pending holds and return live seat counts
create or replace function public.get_seat_counts(p_max_seats integer default 30)
returns table (
  paid_count integer,
  pending_count integer,
  seats_left integer,
  is_sold_out boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_paid integer;
  v_pending integer;
begin
  update public.registrations
  set payment_status = 'expired'
  where payment_status = 'pending'
    and expires_at <= now();

  select
    count(*) filter (where payment_status = 'paid')::integer,
    count(*) filter (where payment_status = 'pending' and expires_at > now())::integer
  into v_paid, v_pending
  from public.registrations;

  return query
  select
    v_paid,
    v_pending,
    greatest(0, p_max_seats - (v_paid + v_pending))::integer,
    (v_paid >= p_max_seats or (v_paid + v_pending) >= p_max_seats);
end;
$$;

-- Atomic seat reservation with transaction advisory lock & duplicate phone protection
create or replace function public.reserve_registration_seat(
  p_full_name text,
  p_phone text,
  p_email text,
  p_age integer,
  p_occupation text,
  p_source text,
  p_amount integer,
  p_price_tier text,
  p_cashfree_order_id text,
  p_max_seats integer default 30,
  p_hold_minutes integer default 20
)
returns table (
  ok boolean,
  reason text,
  registration_id uuid,
  expires_at timestamptz,
  paid_count integer,
  pending_count integer
)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_paid integer;
  v_pending integer;
  v_reg_id uuid;
  v_expires_at timestamptz;
  v_duplicate boolean;
begin
  perform pg_advisory_xact_lock(hashtext('coffee_meetup_calicut_seat_lock'));

  update public.registrations
  set payment_status = 'expired'
  where public.registrations.payment_status = 'pending'
    and public.registrations.expires_at <= now();

  -- Duplicate phone check across paid or active pending registrations
  select exists (
    select 1
    from public.registrations
    where public.registrations.phone = p_phone
      and (
        public.registrations.payment_status = 'paid'
        or (public.registrations.payment_status = 'pending' and public.registrations.expires_at > now())
      )
  ) into v_duplicate;

  select
    coalesce(count(*) filter (where public.registrations.payment_status = 'paid'), 0)::integer,
    coalesce(count(*) filter (where public.registrations.payment_status = 'pending' and public.registrations.expires_at > now()), 0)::integer
  into v_paid, v_pending
  from public.registrations;

  if v_duplicate then
    return query select false, 'DUPLICATE_PHONE'::text, null::uuid, null::timestamptz, v_paid, v_pending;
    return;
  end if;

  if v_paid >= p_max_seats then
    return query select false, 'SOLD_OUT'::text, null::uuid, null::timestamptz, v_paid, v_pending;
    return;
  end if;

  if (v_paid + v_pending) >= p_max_seats then
    return query select false, 'SEATS_HELD'::text, null::uuid, null::timestamptz, v_paid, v_pending;
    return;
  end if;

  v_expires_at := now() + make_interval(mins => p_hold_minutes);

  insert into public.registrations (
    full_name,
    phone,
    email,
    age,
    occupation,
    source,
    amount,
    price_tier,
    cashfree_order_id,
    payment_status,
    expires_at
  )
  values (
    p_full_name,
    p_phone,
    p_email,
    p_age,
    p_occupation,
    p_source,
    p_amount,
    p_price_tier,
    p_cashfree_order_id,
    'pending',
    v_expires_at
  )
  returning id into v_reg_id;

  return query select true, 'RESERVED'::text, v_reg_id, v_expires_at, v_paid, v_pending + 1;
end;
$$;

-- Idempotent helper to mark a registration paid and assign KCM-0001 style ticket_id
create or replace function public.mark_registration_paid(p_order_id text)
returns setof public.registrations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.registrations;
  v_ticket_id text;
begin
  perform pg_advisory_xact_lock(hashtext('coffee_meetup_calicut_paid_' || p_order_id));

  select * into v_row
  from public.registrations
  where cashfree_order_id = p_order_id;

  if not found then
    return;
  end if;

  if v_row.payment_status = 'paid' and v_row.ticket_id is not null then
    return next v_row;
    return;
  end if;

  v_ticket_id := coalesce(
    v_row.ticket_id,
    'KCM-' || lpad(nextval('public.ticket_seq')::text, 4, '0')
  );

  update public.registrations
  set
    payment_status = 'paid',
    paid_at = coalesce(paid_at, now()),
    ticket_id = v_ticket_id
  where id = v_row.id
  returning * into v_row;

  return next v_row;
end;
$$;
