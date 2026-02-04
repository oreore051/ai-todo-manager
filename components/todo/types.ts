/**
 * 할 일 관리를 위한 타입 정의
 */

/**
 * 우선순위 타입
 */
export type Priority = 'low' | 'medium' | 'high';

/**
 * 카테고리 타입
 */
export type Category = 'work' | 'personal' | 'health' | 'study' | 'etc';

/**
 * 할 일 데이터 타입 (Supabase todos 테이블 구조)
 */
export interface Todo {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  priority: Priority;
  category: Category;
  is_completed: boolean;
  due_date: string | null; // ISO 8601 형식
  created_at: string;
  completed_at: string | null;
}

/**
 * 할 일 생성/수정을 위한 폼 데이터 타입
 */
export interface TodoFormData {
  title: string;
  description?: string;
  priority: Priority;
  category: Category;
  due_date?: string;
}

/**
 * 우선순위별 라벨 맵
 */
export const PRIORITY_LABELS: Record<Priority, string> = {
  high: '높음',
  medium: '중간',
  low: '낮음',
};

/**
 * 카테고리별 라벨 맵
 */
export const CATEGORY_LABELS: Record<Category, string> = {
  work: '업무',
  personal: '개인',
  health: '건강',
  study: '학습',
  etc: '기타',
};

/**
 * 우선순위별 스타일 클래스
 */
export const PRIORITY_STYLES: Record<Priority, string> = {
  high: 'bg-[var(--priority-high-bg)] text-[var(--priority-high)] border-[var(--priority-high)]',
  medium: 'bg-[var(--priority-medium-bg)] text-[var(--priority-medium)] border-[var(--priority-medium)]',
  low: 'bg-[var(--priority-low-bg)] text-[var(--priority-low)] border-[var(--priority-low)]',
};

/**
 * 카테고리별 스타일 클래스
 */
export const CATEGORY_STYLES: Record<Category, string> = {
  work: 'bg-[var(--category-work-bg)] text-[var(--category-work)] border-[var(--category-work)]',
  personal: 'bg-[var(--category-personal-bg)] text-[var(--category-personal)] border-[var(--category-personal)]',
  health: 'bg-emerald-50 text-emerald-700 border-emerald-500 dark:bg-emerald-950 dark:text-emerald-400',
  study: 'bg-[var(--category-study-bg)] text-[var(--category-study)] border-[var(--category-study)]',
  etc: 'bg-[var(--category-etc-bg)] text-[var(--category-etc)] border-[var(--category-etc)]',
};
