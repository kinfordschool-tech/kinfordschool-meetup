-- Migration 004: 20-minute seat hold, 'needs_refund' status, #variable_conflict use_column, and strict function grants

alter table public.registrations
  drop constraint if exists registrations_payment_status_check;

alter table public.registrations
  add constraint registrations_payment_status_check
  check (payment_status in ('pending', 'paid', 'failed', 'expired', 'needs_refund'));

-- Update get_seat_counts with qualified column names and strict permissions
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
#variable_conflict use_column
declare
  v_paid integer;
  v_pending integer;
begin
  update public.registrations
  set payment_status = 'expired'
  where public.registrations.payment_status = 'pending'
    and public.registrations.expires_at <= now();

  select
    coalesce(count(*) filter (where public.registrations.payment_status = 'paid'), 0)::integer,
    coalesce(count(*) filter (where public.registrations.payment_status = 'pending' and public.registrations.expires_at > now()), 0)::integer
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

-- Update reserve_registration_seat with #variable_conflict use_column, table-qualified columns, and 20-min default hold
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

  select
    coalesce(count(*) filter (where public.registrations.payment_status = 'paid'), 0)::integer,
    coalesce(count(*) filter (where public.registrations.payment_status = 'pending' and public.registrations.expires_at > now()), 0)::integer
  into v_paid, v_pending
  from public.registrations;

  if v_existing_phone then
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
  returning public.registrations.id into v_reg_id;

  return query select true, 'RESERVED'::text, v_reg_id, v_expires_at, v_paid, v_pending + 1;
end;
$$;

-- Drop old 1-argument signature before replacing with (text, integer)
drop function if exists public.confirm_registration_payment(text);

-- Confirm payment; if hold expired and all seats are already paid, mark as 'needs_refund'
create or replace function public.confirm_registration_payment(
  p_order_id text,
  p_max_seats integer default 30
)
returns setof public.registrations
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_row public.registrations;
  v_paid integer;
  v_ticket text;
begin
  perform pg_advisory_xact_lock(hashtext('coffee_meetup_calicut_seat_lock'));

  select * into v_row
  from public.registrations
  where public.registrations.cashfree_order_id = p_order_id;

  if not found then
    return;
  end if;

  if v_row.payment_status = 'paid' and v_row.ticket_id is not null then
    return next v_row;
    return;
  end if;

  if v_row.payment_status = 'needs_refund' then
    return next v_row;
    return;
  end if;

  select coalesce(count(*) filter (where public.registrations.payment_status = 'paid'), 0)::integer
  into v_paid
  from public.registrations;

  if (v_row.payment_status = 'expired' or v_row.expires_at <= now()) and v_paid >= p_max_seats then
    update public.registrations
    set
      payment_status = 'needs_refund',
      paid_at = coalesce(public.registrations.paid_at, now())
    where public.registrations.id = v_row.id
    returning * into v_row;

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
    paid_at = coalesce(public.registrations.paid_at, now()),
    ticket_id = v_ticket
  where public.registrations.id = v_row.id
  returning * into v_row;

  return next v_row;
end;
$$;

-- Strict function permissions: revoke from public/anon/authenticated, grant to service_role only
revoke execute on function public.get_seat_counts(integer) from public, anon, authenticated;
grant execute on function public.get_seat_counts(integer) to service_role;

revoke execute on function public.reserve_registration_seat(
  text, text, text, integer, text, text, integer, text, text, integer, integer
) from public, anon, authenticated;
grant execute on function public.reserve_registration_seat(
  text, text, text, integer, text, text, integer, text, text, integer, integer
) to service_role;

revoke execute on function public.confirm_registration_payment(text, integer) from public, anon, authenticated;
grant execute on function public.confirm_registration_payment(text, integer) to service_role;
