/**
 * Supabase 관련 타입 정의
 * Database 스키마 타입은 Supabase CLI로 생성 가능
 * 명령어: npx supabase gen types typescript --project-id YOUR_PROJECT_ID > lib/supabase/database.types.ts
 */

/**
 * 사용자 프로필 타입 (확장 예정)
 */
export interface UserProfile {
  id: string;
  email: string;
  name?: string;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

/**
 * 인증 응답 타입
 */
export interface AuthResponse {
  success: boolean;
  error?: string;
  user?: UserProfile;
}
