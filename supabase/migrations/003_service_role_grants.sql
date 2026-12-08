-- Migration 003: Explicit service_role grants (when auto-grant API access is OFF)
-- Keeps RLS enabled with NO public policies.

grant usage on schema public to service_role;
grant all on table public.registrations to service_role;
grant usage, select, update on sequence public.kcm_ticket_seq to service_role;

grant execute on function public.get_seat_counts(integer) to service_role;
grant execute on function public.reserve_registration_seat(
  text, text, text, integer, text, text, integer, text, text, integer, integer
) to service_role;
grant execute on function public.confirm_registration_payment(text) to service_role;
