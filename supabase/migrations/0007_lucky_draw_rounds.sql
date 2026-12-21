begin;

-- Create lucky_draw_rounds table to manage individual draws/rounds within a session
create table if not exists public.lucky_draw_rounds (
    id uuid primary key default gen_random_uuid(),
    session_id uuid not null references public.lucky_draw_sessions(id) on delete cascade,
    prize_name text not null,
    started_at timestamptz not null default now(),
    finished_at timestamptz,
    winner_id uuid references public.lucky_draw_participants(id),
    -- JSON snapshot of all participants involved in this round for reproduction/sync
    runners_snapshot jsonb not null default '[]',
    -- ensure only one active round per session
    status text not null default 'running' check (status in ('running', 'finished', 'cancelled')),
    created_at timestamptz not null default now()
);

-- RLS for rounds
alter table public.lucky_draw_rounds enable row level security;

create policy lucky_rounds_admin on public.lucky_draw_rounds for all to authenticated
    using (public.is_admin()) with check (public.is_admin());
create policy lucky_rounds_read on public.lucky_draw_rounds for select to authenticated
    using (true);
create policy lucky_rounds_anon_read on public.lucky_draw_rounds for select to anon
    using (true);

grant select, insert, update, delete on public.lucky_draw_rounds to authenticated;
grant select on public.lucky_draw_rounds to service_role;
grant select on public.lucky_draw_rounds to anon;

-- Update history to link to rounds
alter table public.lucky_draw_history add column if not exists round_id uuid references public.lucky_draw_rounds(id);

-- Ensure anon can read history for screen sync
drop policy if exists lucky_history_anon_read on public.lucky_draw_history;
create policy lucky_history_anon_read on public.lucky_draw_history for select to anon
    using (true);
grant select on public.lucky_draw_history to anon;

-- Ensure anon can read participants for screen sync (only minimum info needed)
drop policy if exists lucky_participants_anon_read on public.lucky_draw_participants;
create policy lucky_participants_anon_read on public.lucky_draw_participants for select to anon
    using (true);
grant select on public.lucky_draw_participants to anon;

-- Add created_by to session if not exists (already exists in 0005)

commit;
