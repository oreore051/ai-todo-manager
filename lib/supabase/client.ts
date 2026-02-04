import { createBrowserClient } from "@supabase/ssr";

/**
 * 클라이언트 컴포넌트용 Supabase 클라이언트 생성
 * 브라우저 환경에서 실행되며, 자동으로 쿠키를 통한 세션 관리 지원
 * 
 * @returns Supabase 브라우저 클라이언트 인스턴스
 */
export const createClient = () => {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  );
};
