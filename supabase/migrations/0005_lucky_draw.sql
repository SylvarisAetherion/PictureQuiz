begin;

-- 1. Sessions Table
create table if not exists public.lucky_draw_sessions (
    id uuid primary key default gen_random_uuid(),
    name text not null check (char_length(trim(name)) >= 1),
    is_active boolean not null default true,
    created_by uuid references auth.users(id),
    created_at timestamptz not null default now()
);

-- 2. Participants Table
create table if not exists public.lucky_draw_participants (
    id uuid primary key default gen_random_uuid(),
    session_id uuid not null references public.lucky_draw_sessions(id) on delete cascade,
    full_name text not null check (char_length(trim(full_name)) >= 1),
    employee_code text,
    department text,
    short_name text,
    status text not null default 'eligible' check (status in ('eligible', 'won', 'excluded')),
    created_at timestamptz not null default now()
);

-- 3. History Table (Results & Sync)
create table if not exists public.lucky_draw_history (
    id uuid primary key default gen_random_uuid(),
    session_id uuid not null references public.lucky_draw_sessions(id) on delete cascade,
    participant_id uuid not null references public.lucky_draw_participants(id) on delete cascade,
    prize_name text not null,
    winner_name text not null,
    winner_department text,
    runners jsonb not null default '[]',
    drawn_at timestamptz not null default now()
);

-- Enable RLS
alter table public.lucky_draw_sessions enable row level security;
alter table public.lucky_draw_participants enable row level security;
alter table public.lucky_draw_history enable row level security;

-- Policies (Admin only for write, Authenticated for read)
-- Sessions
create policy lucky_sessions_admin on public.lucky_draw_sessions for all to authenticated
    using (public.is_admin()) with check (public.is_admin());
create policy lucky_sessions_read on public.lucky_draw_sessions for select to authenticated
    using (true);

-- Participants
create policy lucky_participants_admin on public.lucky_draw_participants for all to authenticated
    using (public.is_admin()) with check (public.is_admin());
create policy lucky_participants_read on public.lucky_draw_participants for select to authenticated
    using (true);

-- History
create policy lucky_history_admin on public.lucky_draw_history for all to authenticated
    using (public.is_admin()) with check (public.is_admin());
create policy lucky_history_read on public.lucky_draw_history for select to authenticated
    using (true);

-- Grants
grant select, insert, update, delete on public.lucky_draw_sessions to authenticated;
grant select, insert, update, delete on public.lucky_draw_participants to authenticated;
grant select, insert, update, delete on public.lucky_draw_history to authenticated;

grant select on public.lucky_draw_sessions to service_role;
grant select on public.lucky_draw_participants to service_role;
grant select on public.lucky_draw_history to service_role;

commit;
