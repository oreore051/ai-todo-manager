-- ================================================
-- Smart AI Todo List - Supabase Database Schema
-- ================================================
-- 이 스크립트는 Supabase SQL Editor에서 실행할 수 있습니다.
-- PRD 문서의 데이터 구조를 기반으로 작성되었습니다.

-- ================================================
-- 1. Extensions (필요한 확장 기능 활성화)
-- ================================================

-- UUID 생성을 위한 확장
create extension if not exists "uuid-ossp";

-- ================================================
-- 2. Users 프로필 테이블 (auth.users와 1:1 관계)
-- ================================================

-- 사용자 프로필 테이블 생성
create table if not exists public.users (
  id uuid references auth.users on delete cascade primary key,
  email text unique not null,
  name text,
  avatar_url text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- users 테이블에 대한 코멘트
comment on table public.users is '사용자 프로필 정보를 저장하는 테이블 (auth.users와 1:1 관계)';
comment on column public.users.id is 'auth.users.id와 동일한 UUID';
comment on column public.users.email is '사용자 이메일 주소';
comment on column public.users.name is '사용자 이름 (닉네임)';
comment on column public.users.avatar_url is '프로필 이미지 URL';
comment on column public.users.created_at is '계정 생성 시각';
comment on column public.users.updated_at is '프로필 마지막 수정 시각';

-- ================================================
-- 3. Todos 테이블 (할 일 관리)
-- ================================================

-- 할 일 테이블 생성
create table if not exists public.todos (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  title text not null,
  description text,
  priority text check (priority in ('low', 'medium', 'high')) default 'medium' not null,
  category text default 'etc' not null,
  is_completed boolean default false not null,
  due_date timestamptz,
  created_at timestamptz default now() not null,
  completed_at timestamptz,
  
  -- 완료 시각은 is_completed가 true일 때만 값을 가져야 함
  constraint completed_at_check check (
    (is_completed = false and completed_at is null) or
    (is_completed = true)
  )
);

-- todos 테이블에 대한 코멘트
comment on table public.todos is '사용자별 할 일(Todo) 항목을 저장하는 테이블';
comment on column public.todos.id is '할 일 고유 식별자 (UUID)';
comment on column public.todos.user_id is '할 일 소유자 (users.id 참조)';
comment on column public.todos.title is '할 일 제목 (필수)';
comment on column public.todos.description is '할 일 상세 설명 (선택)';
comment on column public.todos.priority is '우선순위: low(낮음), medium(중간), high(높음)';
comment on column public.todos.category is '카테고리: work(업무), personal(개인), study(학습), etc(기타)';
comment on column public.todos.is_completed is '완료 여부 (true: 완료, false: 미완료)';
comment on column public.todos.due_date is '마감 기한 (선택)';
comment on column public.todos.created_at is '할 일 생성 시각';
comment on column public.todos.completed_at is '할 일 완료 시각 (완료 시에만 기록)';

-- ================================================
-- 4. 인덱스 생성 (성능 최적화)
-- ================================================

-- users 테이블 인덱스
create index if not exists users_email_idx on public.users(email);

-- todos 테이블 인덱스
create index if not exists todos_user_id_idx on public.todos(user_id);
create index if not exists todos_created_at_idx on public.todos(created_at desc);
create index if not exists todos_due_date_idx on public.todos(due_date) where due_date is not null;
create index if not exists todos_is_completed_idx on public.todos(is_completed);
create index if not exists todos_priority_idx on public.todos(priority);
create index if not exists todos_category_idx on public.todos(category);

-- 복합 인덱스 (자주 사용되는 쿼리 패턴)
create index if not exists todos_user_completed_idx on public.todos(user_id, is_completed);
create index if not exists todos_user_created_idx on public.todos(user_id, created_at desc);

-- ================================================
-- 5. 트리거 함수 생성
-- ================================================

-- updated_at 자동 업데이트 함수
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- completed_at 자동 설정 함수
create or replace function public.handle_todo_completion()
returns trigger as $$
begin
  -- 완료 상태로 변경되는 경우
  if new.is_completed = true and old.is_completed = false then
    new.completed_at = now();
  -- 미완료 상태로 변경되는 경우
  elsif new.is_completed = false and old.is_completed = true then
    new.completed_at = null;
  end if;
  return new;
end;
$$ language plpgsql;

-- ================================================
-- 6. 트리거 설정
-- ================================================

-- users 테이블: updated_at 자동 업데이트
drop trigger if exists on_users_updated on public.users;
create trigger on_users_updated
  before update on public.users
  for each row
  execute function public.handle_updated_at();

-- todos 테이블: completed_at 자동 관리
drop trigger if exists on_todo_completion on public.todos;
create trigger on_todo_completion
  before update on public.todos
  for each row
  execute function public.handle_todo_completion();

-- ================================================
-- 7. Row Level Security (RLS) 활성화
-- ================================================

-- users 테이블 RLS 활성화
alter table public.users enable row level security;

-- todos 테이블 RLS 활성화
alter table public.todos enable row level security;

-- ================================================
-- 8. RLS 정책 생성 - Users 테이블
-- ================================================

-- 사용자는 자신의 프로필만 조회 가능
drop policy if exists "Users can view own profile" on public.users;
create policy "Users can view own profile"
  on public.users for select
  using (auth.uid() = id);

-- 사용자는 자신의 프로필만 수정 가능
drop policy if exists "Users can update own profile" on public.users;
create policy "Users can update own profile"
  on public.users for update
  using (auth.uid() = id);

-- 사용자는 자신의 프로필만 삭제 가능
drop policy if exists "Users can delete own profile" on public.users;
create policy "Users can delete own profile"
  on public.users for delete
  using (auth.uid() = id);

-- 신규 회원가입 시 프로필 생성 가능
drop policy if exists "Users can insert own profile" on public.users;
create policy "Users can insert own profile"
  on public.users for insert
  with check (auth.uid() = id);

-- ================================================
-- 9. RLS 정책 생성 - Todos 테이블
-- ================================================

-- 사용자는 자신의 할 일만 조회 가능
drop policy if exists "Users can view own todos" on public.todos;
create policy "Users can view own todos"
  on public.todos for select
  using (auth.uid() = user_id);

-- 사용자는 자신의 할 일만 추가 가능
drop policy if exists "Users can insert own todos" on public.todos;
create policy "Users can insert own todos"
  on public.todos for insert
  with check (auth.uid() = user_id);

-- 사용자는 자신의 할 일만 수정 가능
drop policy if exists "Users can update own todos" on public.todos;
create policy "Users can update own todos"
  on public.todos for update
  using (auth.uid() = user_id);

-- 사용자는 자신의 할 일만 삭제 가능
drop policy if exists "Users can delete own todos" on public.todos;
create policy "Users can delete own todos"
  on public.todos for delete
  using (auth.uid() = user_id);

-- ================================================
-- 10. 헬퍼 함수 (선택사항)
-- ================================================

-- 사용자의 할 일 통계 조회 함수
create or replace function public.get_todo_stats(user_uuid uuid)
returns json as $$
declare
  result json;
begin
  select json_build_object(
    'total', count(*),
    'completed', count(*) filter (where is_completed = true),
    'active', count(*) filter (where is_completed = false),
    'high_priority', count(*) filter (where priority = 'high' and is_completed = false),
    'overdue', count(*) filter (where due_date < now() and is_completed = false)
  )
  into result
  from public.todos
  where user_id = user_uuid;
  
  return result;
end;
$$ language plpgsql security definer;

-- 완료율 계산 함수
create or replace function public.calculate_completion_rate(user_uuid uuid)
returns numeric as $$
declare
  total_count integer;
  completed_count integer;
begin
  select count(*) into total_count
  from public.todos
  where user_id = user_uuid;
  
  if total_count = 0 then
    return 0;
  end if;
  
  select count(*) into completed_count
  from public.todos
  where user_id = user_uuid and is_completed = true;
  
  return round((completed_count::numeric / total_count::numeric) * 100, 2);
end;
$$ language plpgsql security definer;

-- ================================================
-- 11. 회원가입 시 자동으로 프로필 생성하는 트리거
-- ================================================

-- 신규 사용자 자동 프로필 생성 함수
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, email, name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$ language plpgsql security definer;

-- auth.users 테이블에 트리거 설정
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ================================================
-- 12. 샘플 데이터 삽입 (선택사항 - 개발/테스트용)
-- ================================================

-- 주의: 실제 운영 환경에서는 이 섹션을 실행하지 마세요!
-- 개발/테스트 환경에서만 사용하세요.

/*
-- 샘플 사용자 프로필 (실제 auth.users에 해당 사용자가 있어야 함)
-- insert into public.users (id, email, name) values
--   ('00000000-0000-0000-0000-000000000001', 'test@example.com', '테스트 사용자');

-- 샘플 할 일 데이터
-- insert into public.todos (user_id, title, description, priority, category, due_date) values
--   ('00000000-0000-0000-0000-000000000001', '프로젝트 기획서 작성', 'Q1 프로젝트 기획서 초안', 'high', 'work', now() + interval '2 days'),
--   ('00000000-0000-0000-0000-000000000001', 'TypeScript 공부', '제네릭과 유틸리티 타입 학습', 'high', 'study', now() + interval '5 days'),
--   ('00000000-0000-0000-0000-000000000001', '운동하기', '헬스장 1시간', 'medium', 'personal', now());
*/

-- ================================================
-- 완료! 🎉
-- ================================================

-- 실행 확인 쿼리
select 'Schema created successfully! 🎉' as status;

-- 테이블 목록 확인
select table_name, table_type
from information_schema.tables
where table_schema = 'public'
  and table_name in ('users', 'todos')
order by table_name;
