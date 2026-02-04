"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { 
  Sparkles, 
  TrendingUp, 
  AlertCircle, 
  CheckCircle2, 
  Calendar,
  Lightbulb,
  Target,
  Clock,
  BarChart3,
  Flame,
  Brain,
  Zap,
  Award,
  TrendingDown,
  RefreshCw,
  Loader2
} from "lucide-react";

/**
 * AI 분석 결과 타입
 */
interface AnalysisData {
  summary: string;
  urgentTasks: string[];
  insights: string[];
  recommendations: string[];
  statistics?: {
    total: number;
    completed: number;
    completionRate: number;
    highPriority: number;
    urgent: number;
  };
  isEmpty?: boolean;
}

/**
 * AI 기반 할 일 분석 컴포넌트
 */
export const TodoAnalysis = () => {
  const [activeTab, setActiveTab] = useState<"today" | "week">("today");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [analysisData, setAnalysisData] = useState<AnalysisData | null>(null);

  /**
   * 탭 변경 시 분석 데이터 초기화
   */
  const handleTabChange = (value: string) => {
    setActiveTab(value as "today" | "week");
    setAnalysisData(null);
    setError("");
  };

  /**
   * AI 분석 요청
   */
  const handleAnalyze = async (period: "today" | "week") => {
    setIsLoading(true);
    setError("");
    setAnalysisData(null);

    try {
      const response = await fetch("/api/ai/analyze-todos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ period }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "AI 분석에 실패했습니다.");
      }

      setAnalysisData(result.data);
    } catch (err: any) {
      console.error("AI 분석 오류:", err);
      setError(err.message || "AI 분석 중 오류가 발생했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * 로딩 스켈레톤
   */
  const LoadingSkeleton = () => (
    <div className="space-y-6 animate-pulse">
      {/* 완료율 스켈레톤 */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
          </div>
          <p className="text-center text-sm text-muted-foreground mt-4">
            AI가 할 일을 분석하고 있어요...
          </p>
        </CardContent>
      </Card>
      
      {/* 카드 스켈레톤 */}
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-32 w-full rounded-lg" />
        <Skeleton className="h-32 w-full rounded-lg" />
      </div>
      
      <Skeleton className="h-48 w-full rounded-lg" />
      <Skeleton className="h-48 w-full rounded-lg" />
    </div>
  );

  /**
   * 오늘의 요약 결과 렌더링
   */
  const TodayAnalysisResult = ({ data }: { data: AnalysisData }) => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* 완료율 - 큰 숫자 + 진행바 */}
      {!data.isEmpty && data.statistics && (
        <Card className="bg-gradient-to-br from-primary/5 via-primary/10 to-purple-50 dark:from-primary/10 dark:via-primary/5 dark:to-purple-950/20 border-primary/20">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <div className="flex items-center justify-center gap-4">
                <div className="text-7xl font-bold text-primary">
                  {data.statistics.completionRate}
                  <span className="text-3xl text-muted-foreground">%</span>
                </div>
                <div className="text-left">
                  <p className="text-sm text-muted-foreground">오늘의 완료율</p>
                  <p className="text-2xl font-semibold text-foreground">
                    {data.statistics.completed}/{data.statistics.total}
                  </p>
                </div>
              </div>
              
              <div className="space-y-2">
                <Progress value={data.statistics.completionRate} className="h-3" />
                <p className="text-sm text-muted-foreground">
                  {data.statistics.completionRate >= 70 
                    ? "🎉 훌륭해요! 목표를 달성하고 있어요!"
                    : data.statistics.completionRate >= 50
                    ? "💪 좋은 페이스예요! 조금만 더 힘내세요!"
                    : "🚀 시작이 반이에요! 하나씩 완료해나가요!"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 요약 */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">📊 전체 요약</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-foreground leading-relaxed">{data.summary}</p>
          
          {data.statistics && !data.isEmpty && (
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">미완료</p>
                <p className="text-2xl font-bold text-foreground">
                  {data.statistics.total - data.statistics.completed}
                </p>
              </div>
              {data.statistics.highPriority > 0 && (
                <div className="p-3 bg-destructive/10 rounded-lg border border-destructive/20">
                  <p className="text-xs text-muted-foreground mb-1">높은 우선순위</p>
                  <p className="text-2xl font-bold text-destructive">
                    {data.statistics.highPriority}
                  </p>
                </div>
              )}
              {data.statistics.urgent > 0 && (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/20 rounded-lg border border-amber-200 dark:border-amber-800">
                  <p className="text-xs text-muted-foreground mb-1">긴급 (내일까지)</p>
                  <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                    {data.statistics.urgent}
                  </p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 오늘 집중해야 할 작업 */}
      {data.urgentTasks && data.urgentTasks.length > 0 && (
        <Card className="border-2 border-destructive/50 shadow-lg">
          <CardHeader className="bg-destructive/5">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-destructive" />
              <CardTitle className="text-lg">🔥 오늘 집중해야 할 작업</CardTitle>
            </div>
            <CardDescription>지금 당장 시작하세요!</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-3">
              {data.urgentTasks.map((task, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 p-4 bg-gradient-to-r from-destructive/10 to-amber-50 dark:from-destructive/20 dark:to-amber-950/20 rounded-lg border-l-4 border-destructive"
                >
                  <div className="p-1.5 bg-destructive text-destructive-foreground rounded-full">
                    <Target className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-foreground">{task}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      우선순위 {index + 1}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 인사이트 & 추천 */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* 인사이트 */}
        {data.insights && data.insights.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-purple-500" />
                <CardTitle className="text-lg">💡 AI 인사이트</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {data.insights.map((insight, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-2 p-3 bg-purple-50 dark:bg-purple-950/20 rounded-lg"
                  >
                    <Lightbulb className="h-4 w-4 text-purple-500 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-foreground leading-relaxed">{insight}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* 추천 사항 */}
        {data.recommendations && data.recommendations.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-amber-500" />
                <CardTitle className="text-lg">⚡ 실행 TIP</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {data.recommendations.map((recommendation, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-950/20 rounded-lg border border-amber-200 dark:border-amber-800"
                  >
                    <CheckCircle2 className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-foreground leading-relaxed">{recommendation}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );

  /**
   * 이번 주 요약 결과 렌더링
   */
  const WeekAnalysisResult = ({ data }: { data: AnalysisData }) => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* 주간 완료율 & 트렌드 */}
      {!data.isEmpty && data.statistics && (
        <div className="grid gap-4 md:grid-cols-3">
          {/* 완료율 */}
          <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border-green-200 dark:border-green-800">
            <CardContent className="pt-6">
              <div className="text-center">
                <Award className="h-8 w-8 text-green-600 dark:text-green-400 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground mb-1">주간 완료율</p>
                <p className="text-4xl font-bold text-green-600 dark:text-green-400">
                  {data.statistics.completionRate}%
                </p>
                <Progress 
                  value={data.statistics.completionRate} 
                  className="h-2 mt-3"
                />
              </div>
            </CardContent>
          </Card>

          {/* 총 할 일 */}
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <BarChart3 className="h-8 w-8 text-primary mx-auto mb-2" />
                <p className="text-sm text-muted-foreground mb-1">총 할 일</p>
                <p className="text-4xl font-bold text-foreground">
                  {data.statistics.total}
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  완료 {data.statistics.completed}개
                </p>
              </div>
            </CardContent>
          </Card>

          {/* 생산성 트렌드 */}
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                {data.statistics.completionRate >= 70 ? (
                  <>
                    <TrendingUp className="h-8 w-8 text-green-600 dark:text-green-400 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground mb-1">생산성</p>
                    <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                      상승 ↗
                    </p>
                  </>
                ) : data.statistics.completionRate >= 50 ? (
                  <>
                    <TrendingUp className="h-8 w-8 text-amber-600 dark:text-amber-400 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground mb-1">생산성</p>
                    <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                      보통 →
                    </p>
                  </>
                ) : (
                  <>
                    <TrendingDown className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground mb-1">생산성</p>
                    <p className="text-2xl font-bold text-muted-foreground">
                      개선 필요 ↓
                    </p>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 전체 요약 */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">📅 이번 주 요약</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-foreground leading-relaxed mb-4">{data.summary}</p>
          
          {data.statistics && !data.isEmpty && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3 bg-muted/50 rounded-lg text-center">
                <p className="text-xs text-muted-foreground mb-1">미완료</p>
                <p className="text-xl font-bold text-foreground">
                  {data.statistics.total - data.statistics.completed}
                </p>
              </div>
              <div className="p-3 bg-green-50 dark:bg-green-950/20 rounded-lg text-center border border-green-200 dark:border-green-800">
                <p className="text-xs text-muted-foreground mb-1">완료</p>
                <p className="text-xl font-bold text-green-600 dark:text-green-400">
                  {data.statistics.completed}
                </p>
              </div>
              {data.statistics.highPriority > 0 && (
                <div className="p-3 bg-destructive/10 rounded-lg text-center border border-destructive/20">
                  <p className="text-xs text-muted-foreground mb-1">높은 우선순위</p>
                  <p className="text-xl font-bold text-destructive">
                    {data.statistics.highPriority}
                  </p>
                </div>
              )}
              {data.statistics.urgent > 0 && (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/20 rounded-lg text-center border border-amber-200 dark:border-amber-800">
                  <p className="text-xs text-muted-foreground mb-1">긴급</p>
                  <p className="text-xl font-bold text-amber-600 dark:text-amber-400">
                    {data.statistics.urgent}
                  </p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 주간 인사이트 & 패턴 분석 */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* 인사이트 */}
        {data.insights && data.insights.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-purple-500" />
                <CardTitle className="text-lg">🧠 주간 패턴 분석</CardTitle>
              </div>
              <CardDescription>이번 주 생산성 인사이트</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {data.insights.map((insight, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 p-3 bg-purple-50 dark:bg-purple-950/20 rounded-lg border border-purple-200 dark:border-purple-800"
                  >
                    <div className="p-1 bg-purple-100 dark:bg-purple-900 rounded">
                      <Lightbulb className="h-3 w-3 text-purple-600 dark:text-purple-400" />
                    </div>
                    <p className="text-sm text-foreground leading-relaxed">{insight}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* 다음 주 계획 제안 */}
        {data.recommendations && data.recommendations.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Target className="h-5 w-5 text-blue-500" />
                <CardTitle className="text-lg">🎯 다음 주 계획</CardTitle>
              </div>
              <CardDescription>AI가 제안하는 실행 전략</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {data.recommendations.map((recommendation, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800"
                  >
                    <div className="p-1 bg-blue-100 dark:bg-blue-900 rounded">
                      <Zap className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                    </div>
                    <p className="text-sm text-foreground leading-relaxed">{recommendation}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* 긴급 할 일 (있는 경우) */}
      {data.urgentTasks && data.urgentTasks.length > 0 && (
        <Card className="border-2 border-destructive/50">
          <CardHeader className="bg-destructive/5">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              <CardTitle className="text-lg">⚠️ 주의 필요</CardTitle>
            </div>
            <CardDescription>이번 주 내 처리해야 할 긴급 작업</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-2">
              {data.urgentTasks.map((task, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2 p-3 bg-destructive/5 rounded-lg border border-destructive/20"
                >
                  <Clock className="h-4 w-4 text-destructive flex-shrink-0" />
                  <span className="text-sm text-foreground">{task}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );

  /**
   * 분석 결과 렌더링 (레거시, 사용 안 함)
   */
  const AnalysisResult = ({ data }: { data: AnalysisData }) => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* 전체 요약 */}
      <Card className="bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 border-primary/20">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <BarChart3 className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold mb-2 text-foreground">📊 전체 요약</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{data.summary}</p>
              
              {/* 통계 */}
              {data.statistics && !data.isEmpty && (
                <div className="flex flex-wrap gap-2 mt-4">
                  <Badge variant="secondary" className="px-3 py-1">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    완료율 {data.statistics.completionRate}%
                  </Badge>
                  {data.statistics.highPriority > 0 && (
                    <Badge variant="destructive" className="px-3 py-1">
                      <AlertCircle className="h-3 w-3 mr-1" />
                      높은 우선순위 {data.statistics.highPriority}개
                    </Badge>
                  )}
                  {data.statistics.urgent > 0 && (
                    <Badge variant="default" className="px-3 py-1">
                      <Clock className="h-3 w-3 mr-1" />
                      긴급 {data.statistics.urgent}개
                    </Badge>
                  )}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 긴급 할 일 */}
      {data.urgentTasks && data.urgentTasks.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              <CardTitle className="text-lg">🚨 긴급 할 일</CardTitle>
            </div>
            <CardDescription>우선적으로 처리가 필요해요</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {data.urgentTasks.map((task, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2 p-3 bg-destructive/5 rounded-lg border border-destructive/20"
                >
                  <Target className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-foreground">{task}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* 인사이트 */}
      {data.insights && data.insights.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg">💡 인사이트</CardTitle>
            </div>
            <CardDescription>AI가 발견한 패턴과 분석이에요</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {data.insights.map((insight, index) => (
                <li
                  key={index}
                  className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg"
                >
                  <div className="p-1 bg-primary/10 rounded">
                    <Lightbulb className="h-3 w-3 text-primary" />
                  </div>
                  <span className="text-sm text-foreground leading-relaxed">{insight}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* 추천 사항 */}
      {data.recommendations && data.recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-500" />
              <CardTitle className="text-lg">✨ 추천 사항</CardTitle>
            </div>
            <CardDescription>생산성을 높이는 실행 가능한 팁이에요</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {data.recommendations.map((recommendation, index) => (
                <li
                  key={index}
                  className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-950/20 rounded-lg border border-amber-200 dark:border-amber-800"
                >
                  <div className="p-1 bg-amber-100 dark:bg-amber-900 rounded">
                    <CheckCircle2 className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                  </div>
                  <span className="text-sm text-foreground leading-relaxed">{recommendation}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              AI 요약 및 분석
            </CardTitle>
            <CardDescription className="mt-1">
              할 일 목록을 분석하여 인사이트와 추천을 제공해요
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <Tabs value={activeTab} onValueChange={handleTabChange}>
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="today" className="gap-2">
              <Calendar className="h-4 w-4" />
              <span className="hidden sm:inline">오늘의 요약</span>
              <span className="sm:hidden">오늘</span>
            </TabsTrigger>
            <TabsTrigger value="week" className="gap-2">
              <TrendingUp className="h-4 w-4" />
              <span className="hidden sm:inline">이번 주 요약</span>
              <span className="sm:hidden">이번 주</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="today" className="space-y-4">
            {!analysisData && !isLoading && !error && (
              <Card className="border-dashed">
                <CardContent className="pt-12 pb-12">
                  <div className="text-center">
                    <div className="mb-6">
                      <div className="inline-flex p-4 bg-primary/10 rounded-full">
                        <Sparkles className="h-12 w-12 text-primary" />
                      </div>
                    </div>
                    <h3 className="text-xl font-semibold mb-2">오늘 하루를 분석해볼까요?</h3>
                    <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                      AI가 오늘의 할 일을 분석하여 완료율, 우선순위, 
                      집중해야 할 작업을 알려드릴게요! 📊
                    </p>
                    <Button onClick={() => handleAnalyze("today")} size="lg" className="gap-2">
                      <Sparkles className="h-5 w-5" />
                      AI 요약 보기
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {isLoading && <LoadingSkeleton />}
            
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="flex items-center justify-between">
                  <span>{error}</span>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => handleAnalyze("today")}
                    className="ml-4"
                  >
                    <RefreshCw className="h-3 w-3 mr-1" />
                    재시도
                  </Button>
                </AlertDescription>
              </Alert>
            )}

            {analysisData && activeTab === "today" && <TodayAnalysisResult data={analysisData} />}
          </TabsContent>

          <TabsContent value="week" className="space-y-4">
            {!analysisData && !isLoading && !error && (
              <Card className="border-dashed">
                <CardContent className="pt-12 pb-12">
                  <div className="text-center">
                    <div className="mb-6">
                      <div className="inline-flex p-4 bg-primary/10 rounded-full">
                        <TrendingUp className="h-12 w-12 text-primary" />
                      </div>
                    </div>
                    <h3 className="text-xl font-semibold mb-2">이번 주를 돌아볼까요?</h3>
                    <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                      AI가 이번 주 생산성 패턴을 분석하고 
                      다음 주 계획을 제안해드릴게요! 📈
                    </p>
                    <Button onClick={() => handleAnalyze("week")} size="lg" className="gap-2">
                      <TrendingUp className="h-5 w-5" />
                      AI 요약 보기
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {isLoading && <LoadingSkeleton />}
            
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="flex items-center justify-between">
                  <span>{error}</span>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => handleAnalyze("week")}
                    className="ml-4"
                  >
                    <RefreshCw className="h-3 w-3 mr-1" />
                    재시도
                  </Button>
                </AlertDescription>
              </Alert>
            )}

            {analysisData && activeTab === "week" && <WeekAnalysisResult data={analysisData} />}
          </TabsContent>
        </Tabs>

        {/* 재분석 버튼 */}
        {analysisData && !isLoading && (
          <div className="mt-6">
            <Separator className="mb-6" />
            <div className="flex items-center justify-center gap-4">
              <p className="text-sm text-muted-foreground">
                더 자세한 분석이 필요하신가요?
              </p>
              <Button 
                variant="outline" 
                onClick={() => handleAnalyze(activeTab)}
                disabled={isLoading}
                className="gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                다시 분석하기
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
