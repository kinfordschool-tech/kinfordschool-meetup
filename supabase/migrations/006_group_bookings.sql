-- Migration 006: Group bookings (up to 5 tickets per booking)
-- Safe to run on existing data: backfills booking_id, tickets_count, is_booker.

alter table public.registrations
  add column if not exists booking_id uuid,
  add column if not exists tickets_count integer not null default 1,
  add column if not exists is_booker boolean not null default true;

update public.registrations
set
  booking_id = coalesce(booking_id, gen_random_uuid()),
  tickets_count = coalesce(tickets_count, 1),
  is_booker = coalesce(is_booker, true)
where booking_id is null;

alter table public.registrations
  alter column booking_id set default gen_random_uuid(),
  alter column booking_id set not null;

-- Allow multiple attendee rows in the same booking to share cashfree_order_id
alter table public.registrations
  drop constraint if exists registrations_cashfree_order_id_key;

create index if not exists idx_registrations_cashfree_order_id
  on public.registrations (cashfree_order_id);

create index if not exists idx_registrations_booking_id
  on public.registrations (booking_id);

-- Atomic multi-seat reservation (1..5 tickets per booking)
drop function if exists public.reserve_registration_seat(
  text, text, text, integer, text, text, integer, text, text, integer, integer
);

create or replace function public.reserve_booking_seats(
  p_booker_phone text,
  p_booker_email text,
  p_source text,
  p_unit_amount integer,
  p_price_tier text,
  p_cashfree_order_id text,
  p_guests jsonb,
  p_max_seats integer default 30,
  p_hold_minutes integer default 20
)
returns table (
  ok boolean,
  reason text,
  booking_id uuid,
  expires_at timestamptz,
  paid_count integer,
  pending_count integer,
  seats_left integer
)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_paid integer;
  v_pending integer;
  v_seats_left integer;
  v_count integer;
  v_booking_id uuid;
  v_expires_at timestamptz;
  v_existing_phone boolean;
  v_idx integer := 0;
  v_guest jsonb;
  v_guest_phone text;
  v_guest_email text;
begin
  perform pg_advisory_xact_lock(hashtext('coffee_meetup_calicut_seat_lock'));

  v_count := coalesce(jsonb_array_length(p_guests), 0);
  if v_count < 1 or v_count > 5 then
    return query select false, 'INVALID_COUNT'::text, null::uuid, null::timestamptz, 0, 0, 0;
    return;
  end if;

  update public.registrations
  set payment_status = 'expired'
  where public.registrations.payment_status = 'pending'
    and public.registrations.expires_at <= now();

  select exists (
    select 1
    from public.registrations
    where public.registrations.phone = p_booker_phone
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

  v_seats_left := greatest(0, p_max_seats - (v_paid + v_pending));

  if v_existing_phone then
    return query select false, 'DUPLICATE_PHONE'::text, null::uuid, null::timestamptz, v_paid, v_pending, v_seats_left;
    return;
  end if;

  if v_paid >= p_max_seats or v_seats_left = 0 then
    return query select false, 'SOLD_OUT'::text, null::uuid, null::timestamptz, v_paid, v_pending, v_seats_left;
    return;
  end if;

  if v_count > v_seats_left then
    return query select false, 'INSUFFICIENT_SEATS'::text, null::uuid, null::timestamptz, v_paid, v_pending, v_seats_left;
    return;
  end if;

  v_booking_id := gen_random_uuid();
  v_expires_at := now() + make_interval(mins => p_hold_minutes);

  for v_guest in select * from jsonb_array_elements(p_guests)
  loop
    v_guest_phone := nullif(trim(coalesce(v_guest->>'phone', '')), '');
    v_guest_email := nullif(trim(coalesce(v_guest->>'email', '')), '');

    insert into public.registrations (
      booking_id,
      tickets_count,
      is_booker,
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
      v_booking_id,
      v_count,
      (v_idx = 0),
      trim(v_guest->>'full_name'),
      coalesce(v_guest_phone, p_booker_phone),
      coalesce(v_guest_email, p_booker_email),
      (v_guest->>'age')::integer,
      trim(v_guest->>'occupation'),
      p_source,
      p_unit_amount,
      p_price_tier,
      p_cashfree_order_id,
      'pending',
      v_expires_at
    );

    v_idx := v_idx + 1;
  end loop;

  return query select true, 'RESERVED'::text, v_booking_id, v_expires_at, v_paid, v_pending + v_count, greatest(0, v_seats_left - v_count);
end;
$$;

-- Confirm all rows of a booking (by cashfree_order_id); assign KCM-0001.. per attendee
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
  v_rows_count integer;
  v_paid integer;
  v_has_expired boolean;
  v_all_paid boolean;
  v_all_refund boolean;
  v_rec public.registrations;
  v_ticket text;
begin
  perform pg_advisory_xact_lock(hashtext('coffee_meetup_calicut_seat_lock'));

  select count(*)::integer into v_rows_count
  from public.registrations
  where public.registrations.cashfree_order_id = p_order_id;

  if v_rows_count = 0 then
    return;
  end if;

  select
    bool_and(public.registrations.payment_status = 'paid' and public.registrations.ticket_id is not null),
    bool_and(public.registrations.payment_status = 'needs_refund'),
    bool_or(public.registrations.payment_status = 'expired' or public.registrations.expires_at <= now())
  into v_all_paid, v_all_refund, v_has_expired
  from public.registrations
  where public.registrations.cashfree_order_id = p_order_id;

  if v_all_paid or v_all_refund then
    return query
    select *
    from public.registrations
    where public.registrations.cashfree_order_id = p_order_id
    order by public.registrations.is_booker desc, public.registrations.created_at asc;
    return;
  end if;

  select coalesce(count(*) filter (where public.registrations.payment_status = 'paid'), 0)::integer
  into v_paid
  from public.registrations;

  if v_has_expired and (v_paid + v_rows_count) > p_max_seats then
    update public.registrations
    set
      payment_status = 'needs_refund',
      paid_at = coalesce(public.registrations.paid_at, now())
    where public.registrations.cashfree_order_id = p_order_id;

    return query
    select *
    from public.registrations
    where public.registrations.cashfree_order_id = p_order_id
    order by public.registrations.is_booker desc, public.registrations.created_at asc;
    return;
  end if;

  for v_rec in
    select *
    from public.registrations
    where public.registrations.cashfree_order_id = p_order_id
    order by public.registrations.is_booker desc, public.registrations.created_at asc
  loop
    v_ticket := coalesce(
      v_rec.ticket_id,
      'KCM-' || lpad(nextval('public.kcm_ticket_seq')::text, 4, '0')
    );

    update public.registrations
    set
      payment_status = 'paid',
      paid_at = coalesce(public.registrations.paid_at, now()),
      ticket_id = v_ticket
    where public.registrations.id = v_rec.id;
  end loop;

  return query
  select *
  from public.registrations
  where public.registrations.cashfree_order_id = p_order_id
  order by public.registrations.is_booker desc, public.registrations.created_at asc;
end;
$$;

revoke execute on function public.get_seat_counts(integer) from public, anon, authenticated;
grant execute on function public.get_seat_counts(integer) to service_role;

revoke execute on function public.reserve_booking_seats(
  text, text, text, integer, text, text, jsonb, integer, integer
) from public, anon, authenticated;
grant execute on function public.reserve_booking_seats(
  text, text, text, integer, text, text, jsonb, integer, integer
) to service_role;

revoke execute on function public.confirm_registration_payment(text, integer) from public, anon, authenticated;
grant execute on function public.confirm_registration_payment(text, integer) to service_role;
