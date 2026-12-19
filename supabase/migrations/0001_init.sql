-- Picture Quiz: schema, RLS, game view/RPC, storage bucket + policies.
-- Chạy trong Supabase Dashboard -> SQL Editor (hoặc `supabase db push`).

------------------------------------------------------------------------
-- profiles + vai trò admin
------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Người dùng chỉ đọc được profile của chính mình; không ai tự sửa role qua API.
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (id = auth.uid());

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated, service_role;

-- Tự tạo profile (role = user) khi có tài khoản mới.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Bổ sung profile cho tài khoản đã tồn tại trước khi chạy migration.
insert into public.profiles (id)
select id from auth.users
on conflict do nothing;

-- Cấp quyền cho service_role và authenticated trên bảng profiles/questions
grant all on public.profiles to service_role, authenticated;
grant all on public.questions to service_role, authenticated;

------------------------------------------------------------------------
-- questions
------------------------------------------------------------------------
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  answer text not null,
  image_paths text[] not null default '{}',
  sort_order integer not null default 0,
  difficulty text not null default 'medium'
    check (difficulty in ('easy', 'medium', 'hard')),
  tags text[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists questions_sort_order_idx
  on public.questions (sort_order);
create index if not exists questions_active_sort_idx
  on public.questions (is_active, sort_order);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists questions_set_updated_at on public.questions;
create trigger questions_set_updated_at
  before update on public.questions
  for each row execute function public.set_updated_at();

alter table public.questions enable row level security;

-- Bảng gốc (có cột đáp án) chỉ admin mới đọc/ghi được.
revoke all on public.questions from anon;

drop policy if exists "questions_admin_all" on public.questions;
create policy "questions_admin_all" on public.questions
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

------------------------------------------------------------------------
-- Dữ liệu công khai cho màn hình game (KHÔNG có đáp án)
------------------------------------------------------------------------
-- View chạy với quyền owner nên bỏ qua RLS của bảng gốc; chỉ lộ các cột an toàn
-- và chỉ các câu đang hoạt động. Việc này là chủ ý.
create or replace view public.game_questions as
  select id, sort_order, difficulty, image_paths
  from public.questions
  where is_active = true;

revoke all on public.game_questions from public;
grant select on public.game_questions to anon, authenticated;

-- Đáp án chỉ trả về khi gọi riêng, theo từng câu.
create or replace function public.get_question_answer(q_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select answer from public.questions
  where id = q_id and is_active = true;
$$;

revoke all on function public.get_question_answer(uuid) from public;
grant execute on function public.get_question_answer(uuid) to anon, authenticated, service_role;

------------------------------------------------------------------------
-- Đổi thứ tự trong một transaction
------------------------------------------------------------------------
create or replace function public.reorder_questions(ids uuid[])
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'not authorized';
  end if;

  update public.questions q
  set sort_order = t.ord
  from unnest(ids) with ordinality as t(id, ord)
  where q.id = t.id;
end;
$$;

revoke all on function public.reorder_questions(uuid[]) from public;
grant execute on function public.reorder_questions(uuid[]) to authenticated, service_role;

------------------------------------------------------------------------
-- Storage: bucket công khai (đọc ảnh), chỉ admin được ghi
------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'question-images',
  'question-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "question_images_admin_select" on storage.objects;
create policy "question_images_admin_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'question-images' and public.is_admin());

drop policy if exists "question_images_admin_insert" on storage.objects;
create policy "question_images_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'question-images' and public.is_admin());

drop policy if exists "question_images_admin_update" on storage.objects;
create policy "question_images_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'question-images' and public.is_admin())
  with check (bucket_id = 'question-images' and public.is_admin());

drop policy if exists "question_images_admin_delete" on storage.objects;
create policy "question_images_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'question-images' and public.is_admin());

------------------------------------------------------------------------
-- Cấp quyền admin (chạy tay sau khi tạo user trong Authentication -> Users):
--   update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'admin@example.com');
------------------------------------------------------------------------
