-- Fix permissions for Lucky Draw tables
begin;

-- Ensure roles have usage on public schema
grant usage on schema public to anon, authenticated;

-- Grants for authenticated users (Staff/Admin)
grant select, insert, update, delete on public.lucky_draw_sessions to authenticated;
grant select, insert, update, delete on public.lucky_draw_participants to authenticated;
grant select, insert, update, delete on public.lucky_draw_history to authenticated;

-- Grants for anonymous users (Public Screen/Audience)
grant select on public.lucky_draw_sessions to anon;
grant select on public.lucky_draw_participants to anon;
grant select on public.lucky_draw_history to anon;

-- Ensure service_role has full access for server-side operations
grant all on public.lucky_draw_sessions to service_role;
grant all on public.lucky_draw_participants to service_role;
grant all on public.lucky_draw_history to service_role;

-- Add RLS policies for anonymous read access (optional but helpful for audience screens)
drop policy if exists lucky_sessions_anon_read on public.lucky_draw_sessions;
create policy lucky_sessions_anon_read on public.lucky_draw_sessions for select to anon
    using (is_active = true);

drop policy if exists lucky_participants_anon_read on public.lucky_draw_participants;
create policy lucky_participants_anon_read on public.lucky_draw_participants for select to anon
    using (true);

drop policy if exists lucky_history_anon_read on public.lucky_draw_history;
create policy lucky_history_anon_read on public.lucky_draw_history for select to anon
    using (true);

commit;
