"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2, Calendar, Clock } from "lucide-react";
import { Todo, PRIORITY_LABELS, CATEGORY_LABELS, PRIORITY_STYLES, CATEGORY_STYLES } from "./types";

/**
 * 개별 할 일을 표시하는 카드 컴포넌트
 */
interface TodoCardProps {
  todo: Todo;
  onToggleComplete: (id: string, completed: boolean) => void;
  onEdit: (todo: Todo) => void;
  onDelete: (id: string) => void;
}

export const TodoCard = ({ todo, onToggleComplete, onEdit, onDelete }: TodoCardProps) => {
  /**
   * 날짜를 포맷팅하여 표시 (YYYY-MM-DD HH:MM)
   */
  const formatDate = (dateString: string | null): string => {
    if (!dateString) return '';
    
    try {
      const date = new Date(dateString);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      
      return `${year}-${month}-${day} ${hours}:${minutes}`;
    } catch {
      return '';
    }
  };

  /**
   * 마감일이 임박했는지 확인 (24시간 이내)
   */
  const isUrgent = (): boolean => {
    if (!todo.due_date || todo.is_completed) return false;
    
    const dueDate = new Date(todo.due_date);
    const now = new Date();
    const diff = dueDate.getTime() - now.getTime();
    const hoursUntilDue = diff / (1000 * 60 * 60);
    
    return hoursUntilDue > 0 && hoursUntilDue <= 24;
  };

  /**
   * 마감일이 지났는지 확인
   */
  const isOverdue = (): boolean => {
    if (!todo.due_date || todo.is_completed) return false;
    
    const dueDate = new Date(todo.due_date);
    const now = new Date();
    
    return dueDate < now;
  };

  return (
    <Card className={`transition-all hover:shadow-md ${todo.is_completed ? 'opacity-60' : ''}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          {/* 완료 체크박스 */}
          <Checkbox
            checked={todo.is_completed}
            onCheckedChange={(checked) => onToggleComplete(todo.id, checked as boolean)}
            className="mt-1"
          />
          
          <div className="flex-1 min-w-0">
            {/* 제목 */}
            <h3 className={`text-lg font-semibold ${todo.is_completed ? 'line-through text-muted-foreground' : ''}`}>
              {todo.title}
            </h3>
            
            {/* 배지 영역 */}
            <div className="flex flex-wrap gap-2 mt-2">
              <Badge variant="outline" className={PRIORITY_STYLES[todo.priority]}>
                {PRIORITY_LABELS[todo.priority]}
              </Badge>
              <Badge variant="outline" className={CATEGORY_STYLES[todo.category]}>
                {CATEGORY_LABELS[todo.category]}
              </Badge>
              
              {/* 긴급 알림 */}
              {isUrgent() && (
                <Badge variant="destructive" className="animate-pulse">
                  <Clock className="w-3 h-3 mr-1" />
                  긴급
                </Badge>
              )}
              
              {/* 지연 알림 */}
              {isOverdue() && (
                <Badge variant="destructive">
                  지연됨
                </Badge>
              )}
            </div>
          </div>
          
          {/* 액션 버튼 */}
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onEdit(todo)}
              className="h-8 w-8"
            >
              <Pencil className="h-4 w-4" />
              <span className="sr-only">수정</span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onDelete(todo.id)}
              className="h-8 w-8 text-destructive hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
              <span className="sr-only">삭제</span>
            </Button>
          </div>
        </div>
      </CardHeader>
      
      {/* 설명 및 날짜 정보 */}
      {(todo.description || todo.due_date) && (
        <CardContent className="pt-0">
          {/* 설명 */}
          {todo.description && (
            <p className={`text-sm text-muted-foreground mb-2 ${todo.is_completed ? 'line-through' : ''}`}>
              {todo.description}
            </p>
          )}
          
          {/* 마감일 */}
          {todo.due_date && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>마감: {formatDate(todo.due_date)}</span>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
};
