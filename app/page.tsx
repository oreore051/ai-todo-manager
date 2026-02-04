"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { TodoForm, TodoList, Todo, TodoFormData, Priority, Category } from "@/components/todo";
import { TodoAnalysis } from "@/components/todo/TodoAnalysis";
import { handleLogout as logoutUser } from "@/lib/auth/logout";
import { ListTodo, Search, LogOut, User, Plus, X, Loader2, AlertCircle, Sparkles, TrendingUp, CheckCircle, Clock } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * 메인 대시보드 페이지
 * 할 일 관리의 모든 기능을 포함하는 메인 화면
 */
const HomePage = () => {
  const router = useRouter();
  const supabase = createClient();
  
  // 사용자 인증 상태
  const [userId, setUserId] = useState<string>("");
  const [userEmail, setUserEmail] = useState<string>("");
  const [userName, setUserName] = useState<string>("");
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  
  // 상태 관리
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isLoadingTodos, setIsLoadingTodos] = useState(false);
  const [todosError, setTodosError] = useState<string>("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "completed">("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | Priority>("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | Category>("all");
  const [sortBy, setSortBy] = useState<"created" | "priority" | "due_date">("created");
  
  // AI 분석 관련 상태
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string>("");
  const [analysisPeriod, setAnalysisPeriod] = useState<"today" | "week">("today");

  /**
   * 할 일 목록 조회 (Supabase)
   */
  const fetchTodos = async (uid: string) => {
    setIsLoadingTodos(true);
    setTodosError("");

    try {
      const { data, error } = await supabase
        .from("todos")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("할 일 조회 오류:", error);
        setTodosError("할 일을 불러오는 중 오류가 발생했습니다.");
        return;
      }

      setTodos(data || []);
    } catch (err) {
      console.error("예상치 못한 오류:", err);
      setTodosError("네트워크 오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setIsLoadingTodos(false);
    }
  };

  /**
   * 사용자 인증 상태 확인 및 실시간 감지
   */
  useEffect(() => {
    // 현재 사용자 정보 가져오기
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        setUserId(user.id);
        setUserEmail(user.email || "");
        setUserName(user.user_metadata?.name || user.email?.split("@")[0] || "사용자");
        
        // 사용자 인증 후 할 일 목록 조회
        await fetchTodos(user.id);
      } else {
        // 미인증 사용자는 Middleware에서 리다이렉트되지만
        // 클라이언트 사이드에서도 체크
        router.push("/login");
      }
      setIsAuthLoading(false);
    };

    getUser();

    // 인증 상태 변화 실시간 감지
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUserId(session.user.id);
        setUserEmail(session.user.email || "");
        setUserName(session.user.user_metadata?.name || session.user.email?.split("@")[0] || "사용자");
        
        // 로그인 시 할 일 목록 새로고침
        fetchTodos(session.user.id);
      } else {
        // 로그아웃 시 즉시 로그인 페이지로
        router.push("/login");
      }
    });

    // 컴포넌트 언마운트 시 구독 해제
    return () => {
      subscription.unsubscribe();
    };
  }, [router, supabase]);

  /**
   * 필터링 및 정렬된 할 일 목록
   */
  const filteredAndSortedTodos = useMemo(() => {
    let filtered = [...todos];

    // 검색 필터
    if (searchQuery) {
      filtered = filtered.filter(
        (todo) =>
          todo.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          todo.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // 상태 필터
    if (statusFilter === "active") {
      filtered = filtered.filter((todo) => !todo.is_completed);
    } else if (statusFilter === "completed") {
      filtered = filtered.filter((todo) => todo.is_completed);
    }

    // 우선순위 필터
    if (priorityFilter !== "all") {
      filtered = filtered.filter((todo) => todo.priority === priorityFilter);
    }

    // 카테고리 필터
    if (categoryFilter !== "all") {
      filtered = filtered.filter((todo) => todo.category === categoryFilter);
    }

    // 정렬
    filtered.sort((a, b) => {
      if (sortBy === "priority") {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      } else if (sortBy === "due_date") {
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
      } else {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
    });

    return filtered;
  }, [todos, searchQuery, statusFilter, priorityFilter, categoryFilter, sortBy]);

  /**
   * 할 일 추가/수정 (Supabase)
   */
  const handleSubmit = async (data: TodoFormData) => {
    setTodosError("");

    try {
      if (editingTodo) {
        // 수정 - Supabase UPDATE
        const { error } = await supabase
          .from("todos")
          .update({
            title: data.title,
            description: data.description || null,
            priority: data.priority,
            category: data.category,
            due_date: data.due_date || null,
          })
          .eq("id", editingTodo.id)
          .eq("user_id", userId); // 본인 소유 항목만 수정

        if (error) {
          console.error("할 일 수정 오류:", error);
          alert("할 일 수정에 실패했습니다. 다시 시도해주세요.");
          return;
        }

        // 성공 시 목록 새로고침
        await fetchTodos(userId);
      } else {
        // 추가 - Supabase INSERT
        const { error } = await supabase.from("todos").insert({
          user_id: userId,
          title: data.title,
          description: data.description || null,
          priority: data.priority,
          category: data.category,
          due_date: data.due_date || null,
          is_completed: false,
        });

        if (error) {
          console.error("할 일 생성 오류:", error);
          alert("할 일 생성에 실패했습니다. 다시 시도해주세요.");
          return;
        }

        // 성공 시 목록 새로고침
        await fetchTodos(userId);
      }

      // 폼 닫기
      setIsFormOpen(false);
      setEditingTodo(null);
    } catch (err) {
      console.error("예상치 못한 오류:", err);
      alert("네트워크 오류가 발생했습니다. 다시 시도해주세요.");
    }
  };

  /**
   * 완료 상태 토글 (Supabase)
   */
  const handleToggleComplete = async (id: string, completed: boolean) => {
    setTodosError("");

    try {
      const { error } = await supabase
        .from("todos")
        .update({ is_completed: completed })
        .eq("id", id)
        .eq("user_id", userId); // 본인 소유 항목만 수정

      if (error) {
        console.error("완료 상태 토글 오류:", error);
        alert("상태 변경에 실패했습니다. 다시 시도해주세요.");
        return;
      }

      // 성공 시 목록 새로고침
      await fetchTodos(userId);
    } catch (err) {
      console.error("예상치 못한 오류:", err);
      alert("네트워크 오류가 발생했습니다. 다시 시도해주세요.");
    }
  };

  /**
   * 수정 모드 열기
   */
  const handleEdit = (todo: Todo) => {
    setEditingTodo(todo);
    setIsFormOpen(true);
  };

  /**
   * 할 일 삭제 (Supabase)
   */
  const handleDelete = async (id: string) => {
    if (!confirm("정말 삭제하시겠습니까?")) {
      return;
    }

    setTodosError("");

    try {
      const { error } = await supabase
        .from("todos")
        .delete()
        .eq("id", id)
        .eq("user_id", userId); // 본인 소유 항목만 삭제

      if (error) {
        console.error("할 일 삭제 오류:", error);
        alert("삭제에 실패했습니다. 다시 시도해주세요.");
        return;
      }

      // 성공 시 목록 새로고침
      await fetchTodos(userId);
    } catch (err) {
      console.error("예상치 못한 오류:", err);
      alert("네트워크 오류가 발생했습니다. 다시 시도해주세요.");
    }
  };

  /**
   * 필터 초기화
   */
  const handleResetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setPriorityFilter("all");
    setCategoryFilter("all");
    setSortBy("created");
  };

  /**
   * 로그아웃 처리
   */
  const handleLogout = async () => {
    // 사용자 확인
    if (!confirm("로그아웃하시겠습니까?")) {
      return;
    }

    // Supabase 로그아웃 호출
    const { success, error } = await logoutUser();

    if (success) {
      // 로그아웃 성공 - 로그인 페이지로 리다이렉트
      router.push("/login");
      router.refresh();
    } else {
      // 로그아웃 실패 - 에러 메시지 표시
      alert(error || "로그아웃 중 오류가 발생했습니다.");
    }
  };

  /**
   * AI 분석 실행
   */
  const handleAnalyze = async (period: "today" | "week") => {
    setIsAnalyzing(true);
    setAnalysisError("");
    setAnalysisPeriod(period);

    try {
      // 기간에 따라 할 일 필터링
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      let filteredTodos = todos;
      if (period === "today") {
        filteredTodos = todos.filter((todo) => {
          const createdDate = new Date(todo.created_at);
          return createdDate >= todayStart;
        });
      } else {
        // 이번 주 (월요일부터 일요일까지)
        const dayOfWeek = now.getDay();
        const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
        const weekStart = new Date(todayStart);
        weekStart.setDate(weekStart.getDate() + mondayOffset);
        
        filteredTodos = todos.filter((todo) => {
          const createdDate = new Date(todo.created_at);
          return createdDate >= weekStart;
        });
      }

      // API 호출
      const response = await fetch("/api/ai/analyze-todos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          todos: filteredTodos,
          period,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "분석에 실패했습니다.");
      }

      setAnalysisResult(result.data);
    } catch (error: any) {
      console.error("AI 분석 오류:", error);
      setAnalysisError(error.message || "분석 중 오류가 발생했습니다.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  /**
   * 인증 확인 중 로딩 화면
   */
  if (isAuthLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">로딩 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-b shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {/* 로고 */}
            <div className="flex items-center gap-3">
              <div className="bg-primary text-primary-foreground p-2 rounded-lg">
                <ListTodo className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold">Smart AI Todo List</h1>
                <p className="text-xs text-muted-foreground">AI가 도와주는 할 일 관리</p>
              </div>
            </div>

            {/* 사용자 메뉴 */}
            {isAuthLoading ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center gap-2">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={`https://api.dicebear.com/7.x/initials/svg?seed=${userName}`} />
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        {userName.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="hidden md:flex md:flex-col md:items-start">
                      <span className="text-sm font-medium">{userName}</span>
                      <span className="text-xs text-muted-foreground">{userEmail}</span>
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium">{userName}</p>
                      <p className="text-xs text-muted-foreground">{userEmail}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>
                    <User className="mr-2 h-4 w-4" />
                    프로필 설정
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-destructive">
                    <LogOut className="mr-2 h-4 w-4" />
                    로그아웃
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* 에러 메시지 */}
        {todosError && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{todosError}</AlertDescription>
          </Alert>
        )}

        {/* AI 요약 및 분석 섹션 */}
        <Card className="mb-6 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 border-2 border-blue-200 dark:border-blue-800">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                <CardTitle className="text-xl">AI 요약 및 분석</CardTitle>
              </div>
            </div>
            <CardDescription>
              AI가 할 일 목록을 분석하여 인사이트와 추천사항을 제공합니다
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <Tabs defaultValue="today" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-4">
                <TabsTrigger value="today">오늘의 요약</TabsTrigger>
                <TabsTrigger value="week">이번 주 요약</TabsTrigger>
              </TabsList>

              <TabsContent value="today" className="space-y-4">
                <Button
                  onClick={() => handleAnalyze("today")}
                  disabled={isAnalyzing || todos.length === 0}
                  className="w-full"
                >
                  {isAnalyzing && analysisPeriod === "today" ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      AI가 분석 중...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      오늘의 할 일 분석하기
                    </>
                  )}
                </Button>

                {analysisError && analysisPeriod === "today" && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{analysisError}</AlertDescription>
                  </Alert>
                )}

                {analysisResult && analysisPeriod === "today" && (
                  <div className="space-y-4 p-4 bg-white dark:bg-gray-900 rounded-lg border">
                    {/* 요약 */}
                    <div className="flex items-start gap-3">
                      <TrendingUp className="h-5 w-5 text-primary mt-1 flex-shrink-0" />
                      <div>
                        <h3 className="font-semibold text-lg mb-1">전체 요약</h3>
                        <p className="text-muted-foreground">{analysisResult.summary}</p>
                      </div>
                    </div>

                    <Separator />

                    {/* 긴급 작업 */}
                    {analysisResult.urgentTasks && analysisResult.urgentTasks.length > 0 && (
                      <>
                        <div className="flex items-start gap-3">
                          <Clock className="h-5 w-5 text-destructive mt-1 flex-shrink-0" />
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg mb-2">긴급 작업</h3>
                            <ul className="space-y-1">
                              {analysisResult.urgentTasks.map((task: string, idx: number) => (
                                <li key={idx} className="text-sm text-muted-foreground flex items-center gap-2">
                                  <span className="text-destructive">•</span>
                                  {task}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                        <Separator />
                      </>
                    )}

                    {/* 인사이트 */}
                    {analysisResult.insights && analysisResult.insights.length > 0 && (
                      <>
                        <div className="flex items-start gap-3">
                          <Sparkles className="h-5 w-5 text-primary mt-1 flex-shrink-0" />
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg mb-2">인사이트</h3>
                            <ul className="space-y-2">
                              {analysisResult.insights.map((insight: string, idx: number) => (
                                <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                                  <span className="text-primary mt-1">💡</span>
                                  <span className="flex-1">{insight}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                        <Separator />
                      </>
                    )}

                    {/* 추천사항 */}
                    {analysisResult.recommendations && analysisResult.recommendations.length > 0 && (
                      <div className="flex items-start gap-3">
                        <CheckCircle className="h-5 w-5 text-green-600 mt-1 flex-shrink-0" />
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg mb-2">추천사항</h3>
                          <ul className="space-y-2">
                            {analysisResult.recommendations.map((rec: string, idx: number) => (
                              <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                                <span className="text-green-600 mt-1">✓</span>
                                <span className="flex-1">{rec}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="week" className="space-y-4">
                <Button
                  onClick={() => handleAnalyze("week")}
                  disabled={isAnalyzing || todos.length === 0}
                  className="w-full"
                >
                  {isAnalyzing && analysisPeriod === "week" ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      AI가 분석 중...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      이번 주 할 일 분석하기
                    </>
                  )}
                </Button>

                {analysisError && analysisPeriod === "week" && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{analysisError}</AlertDescription>
                  </Alert>
                )}

                {analysisResult && analysisPeriod === "week" && (
                  <div className="space-y-4 p-4 bg-white dark:bg-gray-900 rounded-lg border">
                    {/* 요약 */}
                    <div className="flex items-start gap-3">
                      <TrendingUp className="h-5 w-5 text-primary mt-1 flex-shrink-0" />
                      <div>
                        <h3 className="font-semibold text-lg mb-1">전체 요약</h3>
                        <p className="text-muted-foreground">{analysisResult.summary}</p>
                      </div>
                    </div>

                    <Separator />

                    {/* 긴급 작업 */}
                    {analysisResult.urgentTasks && analysisResult.urgentTasks.length > 0 && (
                      <>
                        <div className="flex items-start gap-3">
                          <Clock className="h-5 w-5 text-destructive mt-1 flex-shrink-0" />
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg mb-2">긴급 작업</h3>
                            <ul className="space-y-1">
                              {analysisResult.urgentTasks.map((task: string, idx: number) => (
                                <li key={idx} className="text-sm text-muted-foreground flex items-center gap-2">
                                  <span className="text-destructive">•</span>
                                  {task}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                        <Separator />
                      </>
                    )}

                    {/* 인사이트 */}
                    {analysisResult.insights && analysisResult.insights.length > 0 && (
                      <>
                        <div className="flex items-start gap-3">
                          <Sparkles className="h-5 w-5 text-primary mt-1 flex-shrink-0" />
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg mb-2">인사이트</h3>
                            <ul className="space-y-2">
                              {analysisResult.insights.map((insight: string, idx: number) => (
                                <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                                  <span className="text-primary mt-1">💡</span>
                                  <span className="flex-1">{insight}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                        <Separator />
                      </>
                    )}

                    {/* 추천사항 */}
                    {analysisResult.recommendations && analysisResult.recommendations.length > 0 && (
                      <div className="flex items-start gap-3">
                        <CheckCircle className="h-5 w-5 text-green-600 mt-1 flex-shrink-0" />
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg mb-2">추천사항</h3>
                          <ul className="space-y-2">
                            {analysisResult.recommendations.map((rec: string, idx: number) => (
                              <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                                <span className="text-green-600 mt-1">✓</span>
                                <span className="flex-1">{rec}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Toolbar */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border p-4 mb-6">
          <div className="space-y-4">
            {/* 검색 및 추가 버튼 */}
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="할 일 검색..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Button
                onClick={() => {
                  setEditingTodo(null);
                  setIsFormOpen(true);
                }}
                className="md:w-auto"
              >
                <Plus className="mr-2 h-4 w-4" />
                새 할 일
              </Button>
            </div>

            {/* 필터 및 정렬 */}
            <div className="flex flex-wrap gap-3">
              {/* 상태 필터 */}
              <Select value={statusFilter} onValueChange={(value: any) => setStatusFilter(value)}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="상태" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">전체</SelectItem>
                  <SelectItem value="active">진행 중</SelectItem>
                  <SelectItem value="completed">완료</SelectItem>
                </SelectContent>
              </Select>

              {/* 우선순위 필터 */}
              <Select value={priorityFilter} onValueChange={(value: any) => setPriorityFilter(value)}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="우선순위" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">모든 우선순위</SelectItem>
                  <SelectItem value="high">높음</SelectItem>
                  <SelectItem value="medium">중간</SelectItem>
                  <SelectItem value="low">낮음</SelectItem>
                </SelectContent>
              </Select>

              {/* 카테고리 필터 */}
              <Select value={categoryFilter} onValueChange={(value: any) => setCategoryFilter(value)}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="카테고리" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">모든 카테고리</SelectItem>
                  <SelectItem value="work">업무</SelectItem>
                  <SelectItem value="personal">개인</SelectItem>
                  <SelectItem value="health">건강</SelectItem>
                  <SelectItem value="study">학습</SelectItem>
                  <SelectItem value="etc">기타</SelectItem>
                </SelectContent>
              </Select>

              {/* 정렬 */}
              <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="정렬" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="created">생성일순</SelectItem>
                  <SelectItem value="priority">우선순위순</SelectItem>
                  <SelectItem value="due_date">마감일순</SelectItem>
                </SelectContent>
              </Select>

              {/* 필터 초기화 */}
              <Button variant="outline" onClick={handleResetFilters} size="sm">
                <X className="mr-2 h-4 w-4" />
                초기화
              </Button>
            </div>

            {/* 활성 필터 표시 */}
            {(searchQuery || statusFilter !== "all" || priorityFilter !== "all" || categoryFilter !== "all") && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>활성 필터:</span>
                {searchQuery && <Badge variant="secondary">검색: {searchQuery}</Badge>}
                {statusFilter !== "all" && <Badge variant="secondary">상태: {statusFilter === "active" ? "진행 중" : "완료"}</Badge>}
                {priorityFilter !== "all" && <Badge variant="secondary">우선순위: {priorityFilter}</Badge>}
                {categoryFilter !== "all" && <Badge variant="secondary">카테고리: {categoryFilter}</Badge>}
              </div>
            )}
          </div>
        </div>

        {/* AI 요약 및 분석 섹션 */}
        <div className="mb-6">
          <TodoAnalysis />
        </div>

        {/* Main Area - Form & List */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* TodoForm */}
          {isFormOpen && (
            <div className="lg:col-span-1">
              <TodoForm
                todo={editingTodo}
                onSubmit={handleSubmit}
                onCancel={() => {
                  setIsFormOpen(false);
                  setEditingTodo(null);
                }}
              />
            </div>
          )}

          {/* TodoList */}
          <div className={isFormOpen ? "lg:col-span-2" : "lg:col-span-3"}>
            <TodoList
              todos={filteredAndSortedTodos}
              isLoading={isLoadingTodos}
              onToggleComplete={handleToggleComplete}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default HomePage;
