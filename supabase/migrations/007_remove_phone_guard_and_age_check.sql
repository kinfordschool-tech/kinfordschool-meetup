-- Migration 007: Remove duplicate phone guard and age check constraint

alter table public.registrations
  drop constraint if exists registrations_age_check,
  drop constraint if exists registrations_phone_key,
  drop constraint if exists registrations_email_key;

drop index if exists public.registrations_phone_key;
drop index if exists public.registrations_email_key;
drop index if exists public.idx_registrations_phone_unique;
drop index if exists public.idx_registrations_email_unique;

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

  select
    coalesce(count(*) filter (where public.registrations.payment_status = 'paid'), 0)::integer,
    coalesce(count(*) filter (where public.registrations.payment_status = 'pending' and public.registrations.expires_at > now()), 0)::integer
  into v_paid, v_pending
  from public.registrations;

  v_seats_left := greatest(0, p_max_seats - (v_paid + v_pending));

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

revoke execute on function public.reserve_booking_seats(
  text, text, text, integer, text, text, jsonb, integer, integer
) from public, anon, authenticated;
grant execute on function public.reserve_booking_seats(
  text, text, text, integer, text, text, jsonb, integer, integer
) to service_role;
