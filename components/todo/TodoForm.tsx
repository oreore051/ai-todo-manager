"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Todo, 
  TodoFormData, 
  Priority, 
  Category, 
  PRIORITY_LABELS, 
  CATEGORY_LABELS 
} from "./types";
import { Loader2, Sparkles, AlertCircle } from "lucide-react";
import { Separator } from "@/components/ui/separator";

/**
 * 할 일 추가/편집 폼 컴포넌트
 */
interface TodoFormProps {
  todo?: Todo | null; // 편집 모드일 때 기존 데이터
  onSubmit: (data: TodoFormData) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

export const TodoForm = ({ todo, onSubmit, onCancel, isLoading = false }: TodoFormProps) => {
  const [formData, setFormData] = useState<TodoFormData>({
    title: '',
    description: '',
    priority: 'medium',
    category: 'etc',
    due_date: '',
  });

  const [errors, setErrors] = useState<Partial<Record<keyof TodoFormData, string>>>({});
  
  // AI 관련 상태
  const [aiInput, setAiInput] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string>('');

  /**
   * 편집 모드일 때 기존 데이터로 폼 초기화
   */
  useEffect(() => {
    if (todo) {
      setFormData({
        title: todo.title,
        description: todo.description || '',
        priority: todo.priority,
        category: todo.category,
        due_date: todo.due_date ? todo.due_date.slice(0, 16) : '', // datetime-local 형식
      });
    }
  }, [todo]);

  /**
   * 폼 유효성 검사
   */
  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof TodoFormData, string>> = {};

    if (!formData.title.trim()) {
      newErrors.title = '제목을 입력해주세요.';
    } else if (formData.title.length > 100) {
      newErrors.title = '제목은 100자 이내로 입력해주세요.';
    }

    if (formData.description && formData.description.length > 500) {
      newErrors.description = '설명은 500자 이내로 입력해주세요.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * 폼 제출 처리
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      await onSubmit({
        ...formData,
        description: formData.description || undefined,
        due_date: formData.due_date || undefined,
      });
    } catch (error) {
      console.error('할 일 저장 오류:', error);
    }
  };

  /**
   * 입력 필드 변경 처리
   */
  const handleChange = (field: keyof TodoFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // 입력 시 해당 필드의 에러 제거
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  /**
   * AI로 할 일 생성
   */
  const handleAiGenerate = async () => {
    if (!aiInput.trim()) {
      setAiError('할 일 내용을 입력해주세요.');
      return;
    }

    setIsAiLoading(true);
    setAiError('');

    try {
      const response = await fetch('/api/ai/parse-todo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: aiInput }),
      });

      const result = await response.json();

      if (!response.ok) {
        // 오류 코드별 처리
        const errorMessage = result.error || 'AI 생성에 실패했습니다.';
        const errorCode = result.code;
        
        // 429 오류 (할당량 초과)인 경우 특별 처리
        if (response.status === 429) {
          const retryAfter = result.retry_after || 60;
          throw new Error(`${errorMessage} (${retryAfter}초 후 재시도 가능)`);
        }
        
        // 400 오류 (잘못된 입력)인 경우
        if (response.status === 400) {
          switch (errorCode) {
            case 'TOO_SHORT':
              throw new Error('할 일 내용을 더 자세히 입력해주세요. (최소 2자)');
            case 'TOO_LONG':
              throw new Error('입력이 너무 깁니다. (최대 500자)');
            case 'INVALID_CONTENT':
              throw new Error('유효한 내용을 입력해주세요.');
            default:
              throw new Error(errorMessage);
          }
        }
        
        throw new Error(errorMessage);
      }

      // 생성된 데이터로 폼 자동 입력
      const { data } = result;
      
      // due_date와 due_time을 합쳐서 datetime-local 형식으로 변환
      let dueDateValue = '';
      if (data.due_date) {
        dueDateValue = `${data.due_date}T${data.due_time || '09:00'}`;
      }

      setFormData({
        title: data.title,
        description: data.description || '',
        priority: data.priority,
        category: data.category,
        due_date: dueDateValue,
      });

      // AI 입력창 초기화
      setAiInput('');
      
      // 성공 메시지
      console.log('✅ AI 생성 완료:', data);
    } catch (error: any) {
      console.error('❌ AI 생성 오류:', error);
      setAiError(error.message || '할 일 생성 중 오류가 발생했습니다.');
    } finally {
      setIsAiLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{todo ? '할 일 수정' : '새 할 일 추가'}</CardTitle>
      </CardHeader>
      
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {/* AI 기반 할 일 생성 */}
          {!todo && (
            <>
              <div className="space-y-3 p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <Label className="text-sm font-semibold text-primary">
                    AI로 빠르게 생성하기
                  </Label>
                </div>
                
                <Textarea
                  placeholder="예: 내일 오후 3시까지 중요한 팀 회의 준비하기"
                  value={aiInput}
                  onChange={(e) => {
                    setAiInput(e.target.value);
                    setAiError('');
                  }}
                  disabled={isAiLoading}
                  rows={2}
                  className="resize-none"
                />
                
                <Button
                  type="button"
                  onClick={handleAiGenerate}
                  disabled={isAiLoading || !aiInput.trim()}
                  className="w-full"
                  variant="default"
                >
                  {isAiLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      AI가 생성 중...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      AI로 생성하기
                    </>
                  )}
                </Button>

                {aiError && (
                  <Alert variant="destructive" className="mt-2">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{aiError}</AlertDescription>
                  </Alert>
                )}
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <Separator />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">
                    또는 직접 입력
                  </span>
                </div>
              </div>
            </>
          )}

          {/* 제목 */}
          <div className="space-y-2">
            <Label htmlFor="title">
              제목 <span className="text-destructive">*</span>
            </Label>
            <Input
              id="title"
              placeholder="할 일 제목을 입력하세요"
              value={formData.title}
              onChange={(e) => handleChange('title', e.target.value)}
              disabled={isLoading}
              className={errors.title ? 'border-destructive' : ''}
            />
            {errors.title && (
              <p className="text-sm text-destructive">{errors.title}</p>
            )}
          </div>

          {/* 설명 */}
          <div className="space-y-2">
            <Label htmlFor="description">설명</Label>
            <Textarea
              id="description"
              placeholder="상세 설명을 입력하세요 (선택사항)"
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              disabled={isLoading}
              rows={4}
              className={errors.description ? 'border-destructive' : ''}
            />
            {errors.description && (
              <p className="text-sm text-destructive">{errors.description}</p>
            )}
          </div>

          {/* 우선순위와 카테고리 */}
          <div className="grid grid-cols-2 gap-4">
            {/* 우선순위 */}
            <div className="space-y-2">
              <Label htmlFor="priority">우선순위</Label>
              <Select
                value={formData.priority}
                onValueChange={(value) => handleChange('priority', value as Priority)}
                disabled={isLoading}
              >
                <SelectTrigger id="priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(PRIORITY_LABELS) as Priority[]).map((priority) => (
                    <SelectItem key={priority} value={priority}>
                      {PRIORITY_LABELS[priority]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 카테고리 */}
            <div className="space-y-2">
              <Label htmlFor="category">카테고리</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => handleChange('category', value as Category)}
                disabled={isLoading}
              >
                <SelectTrigger id="category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(CATEGORY_LABELS) as Category[]).map((category) => (
                    <SelectItem key={category} value={category}>
                      {CATEGORY_LABELS[category]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* 마감일 */}
          <div className="space-y-2">
            <Label htmlFor="due_date">마감일</Label>
            <Input
              id="due_date"
              type="datetime-local"
              value={formData.due_date}
              onChange={(e) => handleChange('due_date', e.target.value)}
              disabled={isLoading}
            />
          </div>
        </CardContent>

        <CardFooter className="flex gap-2 justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isLoading}
          >
            취소
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {todo ? '수정' : '추가'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
};
