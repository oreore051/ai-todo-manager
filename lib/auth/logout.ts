import { createClient } from "@/lib/supabase/client";

/**
 * 로그아웃 처리 함수
 * Supabase 세션을 종료하고 사용자를 로그아웃시킴
 * 
 * @returns 성공 여부와 에러 메시지
 */
export const handleLogout = async (): Promise<{ success: boolean; error?: string }> => {
  try {
    const supabase = createClient();

    // Supabase 로그아웃 호출
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("로그아웃 오류:", error);
      return {
        success: false,
        error: "로그아웃 중 오류가 발생했습니다. 다시 시도해주세요.",
      };
    }

    console.log("로그아웃 성공");
    return { success: true };
  } catch (error) {
    console.error("로그아웃 예외:", error);
    return {
      success: false,
      error: "로그아웃 중 오류가 발생했습니다.",
    };
  }
};

/**
 * 현재 로그인된 사용자 정보 조회
 * 
 * @returns 사용자 정보 또는 null
 */
export const getCurrentUser = async () => {
  try {
    const supabase = createClient();
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error) {
      console.error("사용자 조회 오류:", error);
      return null;
    }

    return user;
  } catch (error) {
    console.error("사용자 조회 예외:", error);
    return null;
  }
};
