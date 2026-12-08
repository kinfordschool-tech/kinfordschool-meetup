-- Migration 002: Ticket IDs (KCM-0001), email tracking, and duplicate phone protection

alter table public.registrations
  add column if not exists ticket_id text unique,
  add column if not exists email_sent_at timestamptz;

create sequence if not exists public.kcm_ticket_seq start 1;

-- Update reserve_registration_seat to also prevent duplicate active/paid phone numbers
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
  v_existing_phone boolean;
begin
  perform pg_advisory_xact_lock(hashtext('coffee_meetup_calicut_seat_lock'));

  update public.registrations
  set payment_status = 'expired'
  where public.registrations.payment_status = 'pending'
    and public.registrations.expires_at <= now();

  select exists (
    select 1
    from public.registrations
    where public.registrations.phone = p_phone
      and (
        public.registrations.payment_status = 'paid'
        or (public.registrations.payment_status = 'pending' and public.registrations.expires_at > now())
      )
  ) into v_existing_phone;

  if v_existing_phone then
    select
      coalesce(count(*) filter (where public.registrations.payment_status = 'paid'), 0)::integer,
      coalesce(count(*) filter (where public.registrations.payment_status = 'pending' and public.registrations.expires_at > now()), 0)::integer
    into v_paid, v_pending
    from public.registrations;

    return query select false, 'DUPLICATE_PHONE'::text, null::uuid, null::timestamptz, v_paid, v_pending;
    return;
  end if;

  select
    coalesce(count(*) filter (where public.registrations.payment_status = 'paid'), 0)::integer,
    coalesce(count(*) filter (where public.registrations.payment_status = 'pending' and public.registrations.expires_at > now()), 0)::integer
  into v_paid, v_pending
  from public.registrations;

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

-- Atomically mark a registration paid and assign a sequential ticket ID (KCM-0001)
create or replace function public.confirm_registration_payment(
  p_order_id text
)
returns setof public.registrations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.registrations;
  v_ticket text;
begin
  perform pg_advisory_xact_lock(hashtext('coffee_meetup_calicut_ticket_' || p_order_id));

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

  v_ticket := coalesce(
    v_row.ticket_id,
    'KCM-' || lpad(nextval('public.kcm_ticket_seq')::text, 4, '0')
  );

  update public.registrations
  set
    payment_status = 'paid',
    paid_at = coalesce(paid_at, now()),
    ticket_id = v_ticket
  where id = v_row.id
  returning * into v_row;

  return next v_row;
end;
$$;
