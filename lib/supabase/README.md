# Supabase 설정 가이드

이 폴더는 AI 할 일 관리 프로젝트의 Supabase 연동을 위한 클라이언트 설정 파일을 포함합니다.

## 📁 파일 구조

```
lib/supabase/
├── server.ts       # 서버 컴포넌트용 클라이언트
├── client.ts       # 클라이언트 컴포넌트용 클라이언트
├── types.ts        # Supabase 관련 타입 정의
└── README.md       # 이 파일
```

## 🔧 환경 변수 설정

`.env.local` 파일에 다음 환경 변수가 필요합니다:

```env
NEXT_PUBLIC_SUPABASE_URL=your_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_anon_key
```

### 환경 변수 찾는 방법

1. [Supabase Dashboard](https://app.supabase.com) 접속
2. 프로젝트 선택
3. **Settings** → **API** 메뉴로 이동
4. **Project URL**과 **anon public** 키 복사

## 📖 사용 방법

### 1. 서버 컴포넌트에서 사용

```typescript
import { createClient } from "@/lib/supabase/server";

// Server Component
const TodosPage = async () => {
  const supabase = await createClient();
  
  const { data: todos, error } = await supabase
    .from("todos")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("할 일 조회 오류:", error);
    return <div>오류가 발생했습니다.</div>;
  }

  return <TodoList todos={todos} />;
};
```

### 2. 클라이언트 컴포넌트에서 사용

```typescript
"use client";

import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";

const TodosClient = () => {
  const [todos, setTodos] = useState([]);
  const supabase = createClient();

  useEffect(() => {
    const fetchTodos = async () => {
      const { data } = await supabase.from("todos").select("*");
      setTodos(data || []);
    };

    fetchTodos();
  }, []);

  return <div>{/* 할 일 목록 렌더링 */}</div>;
};
```

### 3. Server Actions에서 사용

```typescript
"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export const createTodo = async (formData: FormData) => {
  const supabase = await createClient();
  
  const { data, error } = await supabase
    .from("todos")
    .insert({
      title: formData.get("title"),
      description: formData.get("description"),
    })
    .select()
    .single();

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/");
  return { success: true, data };
};
```

## 🔐 인증 예제

### 로그인

```typescript
const supabase = createClient();

const { data, error } = await supabase.auth.signInWithPassword({
  email: "user@example.com",
  password: "password123",
});
```

### 회원가입

```typescript
const supabase = createClient();

const { data, error } = await supabase.auth.signUp({
  email: "user@example.com",
  password: "password123",
  options: {
    data: {
      name: "홍길동",
    },
  },
});
```

### 로그아웃

```typescript
const supabase = createClient();

await supabase.auth.signOut();
```

### 현재 사용자 확인

```typescript
const supabase = await createClient();
const { data: { user } } = await supabase.auth.getUser();

if (!user) {
  redirect("/login");
}
```

## 🗄️ 데이터베이스 스키마

### todos 테이블 생성 SQL

```sql
-- todos 테이블 생성
create table public.todos (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  title text not null,
  description text,
  priority text check (priority in ('low', 'medium', 'high')) default 'medium',
  category text default 'etc',
  is_completed boolean default false,
  due_date timestamptz,
  created_at timestamptz default now(),
  completed_at timestamptz
);

-- RLS(Row Level Security) 활성화
alter table public.todos enable row level security;

-- 본인의 할 일만 조회 가능
create policy "Users can view their own todos"
  on public.todos for select
  using (auth.uid() = user_id);

-- 본인의 할 일만 추가 가능
create policy "Users can insert their own todos"
  on public.todos for insert
  with check (auth.uid() = user_id);

-- 본인의 할 일만 수정 가능
create policy "Users can update their own todos"
  on public.todos for update
  using (auth.uid() = user_id);

-- 본인의 할 일만 삭제 가능
create policy "Users can delete their own todos"
  on public.todos for delete
  using (auth.uid() = user_id);

-- 인덱스 생성 (성능 최적화)
create index todos_user_id_idx on public.todos(user_id);
create index todos_created_at_idx on public.todos(created_at desc);
```

## 🔄 실시간 구독 (선택사항)

```typescript
const supabase = createClient();

const channel = supabase
  .channel("todos-changes")
  .on(
    "postgres_changes",
    {
      event: "*",
      schema: "public",
      table: "todos",
    },
    (payload) => {
      console.log("변경 감지:", payload);
      // 상태 업데이트 로직
    }
  )
  .subscribe();

// 컴포넌트 언마운트 시 구독 해제
return () => {
  supabase.removeChannel(channel);
};
```

## 🛡️ 보안 모범 사례

1. **환경 변수 보호**: `.env.local` 파일은 절대 Git에 커밋하지 마세요
2. **RLS 필수**: 모든 테이블에 Row Level Security 정책을 적용하세요
3. **서버 우선**: 민감한 데이터는 서버 컴포넌트에서 처리하세요
4. **API Key 구분**: 
   - `anon key`: 클라이언트에서 사용
   - `service_role key`: 서버에서만 사용 (절대 클라이언트 노출 금지)

## 📚 추가 리소스

- [Supabase 공식 문서](https://supabase.com/docs)
- [Next.js + Supabase 가이드](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs)
- [Supabase Auth 가이드](https://supabase.com/docs/guides/auth)
- [RLS 가이드](https://supabase.com/docs/guides/auth/row-level-security)
