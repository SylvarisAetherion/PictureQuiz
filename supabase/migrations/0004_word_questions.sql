begin;
create table if not exists public.word_questions (
 id uuid primary key default gen_random_uuid(),
 prompt text not null check (char_length(trim(prompt)) between 1 and 240),
 answer text not null check (char_length(trim(answer)) between 1 and 100),
 hint text generated always as (left(trim(answer),1)) stored,
 sort_order integer not null check (sort_order between 1 and 999999),
 is_active boolean not null default true,
 created_at timestamptz not null default now()
);
alter table public.word_questions enable row level security;
revoke all on public.word_questions from public, anon, authenticated;
grant select,insert,update,delete on public.word_questions to authenticated;
grant select on public.word_questions to service_role;
drop policy if exists word_admin on public.word_questions;
create policy word_admin on public.word_questions for all to authenticated
 using (public.is_admin()) with check (public.is_admin());
commit;
