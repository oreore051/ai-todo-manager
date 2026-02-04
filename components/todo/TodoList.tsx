"use client";

import { Todo } from "./types";
import { TodoCard } from "./TodoCard";
import { Empty } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ListTodo } from "lucide-react";

/**
 * 할 일 목록을 표시하는 컴포넌트
 */
interface TodoListProps {
  todos: Todo[];
  isLoading?: boolean;
  onToggleComplete: (id: string, completed: boolean) => void;
  onEdit: (todo: Todo) => void;
  onDelete: (id: string) => void;
  onAddNew?: () => void;
}

export const TodoList = ({
  todos,
  isLoading = false,
  onToggleComplete,
  onEdit,
  onDelete,
  onAddNew,
}: TodoListProps) => {
  /**
   * 로딩 스켈레톤 UI
   */
  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="border rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Skeleton className="h-5 w-5 rounded" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-3/4" />
                <div className="flex gap-2">
                  <Skeleton className="h-5 w-16" />
                  <Skeleton className="h-5 w-16" />
                </div>
                <Skeleton className="h-4 w-full" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  /**
   * 빈 상태 UI
   */
  if (todos.length === 0) {
    return (
      <Empty
        icon={ListTodo}
        title="할 일이 없습니다"
        description="새로운 할 일을 추가하여 생산성을 높여보세요!"
      >
        {onAddNew && (
          <Button onClick={onAddNew} className="mt-4">
            할 일 추가하기
          </Button>
        )}
      </Empty>
    );
  }

  /**
   * 완료된 할 일과 미완료 할 일 분리
   */
  const incompleteTodos = todos.filter((todo) => !todo.is_completed);
  const completedTodos = todos.filter((todo) => todo.is_completed);

  return (
    <div className="space-y-6">
      {/* 진행 중인 할 일 */}
      {incompleteTodos.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            진행 중 ({incompleteTodos.length})
          </h2>
          <div className="space-y-3">
            {incompleteTodos.map((todo) => (
              <TodoCard
                key={todo.id}
                todo={todo}
                onToggleComplete={onToggleComplete}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </div>
        </div>
      )}

      {/* 완료된 할 일 */}
      {completedTodos.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-muted-foreground">
            완료됨 ({completedTodos.length})
          </h2>
          <div className="space-y-3">
            {completedTodos.map((todo) => (
              <TodoCard
                key={todo.id}
                todo={todo}
                onToggleComplete={onToggleComplete}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </div>
        </div>
      )}

      {/* 통계 정보 */}
      <div className="text-sm text-muted-foreground text-center py-4 border-t">
        전체 {todos.length}개 중 {completedTodos.length}개 완료
        {todos.length > 0 && (
          <span className="ml-2">
            ({Math.round((completedTodos.length / todos.length) * 100)}%)
          </span>
        )}
      </div>
    </div>
  );
};
