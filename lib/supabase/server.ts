import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * 서버 컴포넌트 및 Server Actions용 Supabase 클라이언트 생성
 * 쿠키를 통한 세션 관리를 지원하며, Server Component에서 안전하게 사용 가능
 * 
 * @returns Supabase 서버 클라이언트 인스턴스
 */
export const createClient = async () => {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        /**
         * 쿠키 값 조회
         */
        getAll() {
          return cookieStore.getAll();
        },
        /**
         * 쿠키 값 설정
         */
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Component에서 setAll을 호출하면 오류가 발생할 수 있음
            // 이는 정상적인 동작이며, Middleware나 Server Action에서만 쿠키 설정 가능
          }
        },
      },
    }
  );
};
