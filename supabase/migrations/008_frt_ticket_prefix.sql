-- Migration 008: Use FRT- ticket prefix for new bookings (existing KCM- tickets remain valid)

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
      'FRT-' || lpad(nextval('public.kcm_ticket_seq')::text, 4, '0')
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

revoke execute on function public.confirm_registration_payment(text, integer) from public, anon, authenticated;
grant execute on function public.confirm_registration_payment(text, integer) to service_role;
