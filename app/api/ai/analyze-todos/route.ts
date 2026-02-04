import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * AI 기반 할 일 분석 API
 * 사용자의 할 일 목록을 분석하여 요약 및 인사이트 제공
 */

// Gemini API 클라이언트 초기화
const genAI = new GoogleGenerativeAI(
  process.env.GOOGLE_GENERATIVE_AI_API_KEY || 
  process.env.GOOGLE_GENERATIVE_ALAPILKEY || 
  ""
);

/**
 * 날짜 범위 계산
 */
const getDateRange = (period: "today" | "week") => {
  const now = new Date();
  const koreaOffset = 9 * 60; // UTC+9
  const koreaTime = new Date(now.getTime() + koreaOffset * 60 * 1000);
  
  const today = koreaTime.toISOString().split("T")[0];
  
  if (period === "today") {
    return { start: today, end: today };
  }
  
  // 이번 주 (월요일 ~ 일요일)
  const currentDay = koreaTime.getDay(); // 0=일요일
  const monday = new Date(koreaTime);
  monday.setDate(monday.getDate() - currentDay + (currentDay === 0 ? -6 : 1));
  
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  
  return {
    start: monday.toISOString().split("T")[0],
    end: sunday.toISOString().split("T")[0],
  };
};

/**
 * POST /api/ai/analyze-todos
 * 할 일 목록 분석 및 인사이트 제공
 */
export async function POST(request: NextRequest) {
  try {
    // 요청 본문 파싱
    const { period } = await request.json();

    // 입력 검증
    if (!period || !["today", "week"].includes(period)) {
      return NextResponse.json(
        { 
          error: "분석 기간을 선택해주세요. (today 또는 week)",
          code: "INVALID_PERIOD"
        },
        { status: 400 }
      );
    }

    // Supabase 클라이언트 생성
    const supabase = createClient();
    
    // 사용자 인증 확인
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { 
          error: "로그인이 필요합니다.",
          code: "UNAUTHORIZED"
        },
        { status: 401 }
      );
    }

    // 날짜 범위 계산
    const { start, end } = getDateRange(period);

    // 할 일 목록 조회
    const { data: todos, error: fetchError } = await supabase
      .from("todos")
      .select("*")
      .eq("user_id", user.id)
      .gte("created_at", `${start}T00:00:00`)
      .lte("created_at", `${end}T23:59:59`)
      .order("created_at", { ascending: false });

    if (fetchError) {
      console.error("할 일 조회 오류:", fetchError);
      return NextResponse.json(
        { 
          error: "할 일을 불러오는 중 오류가 발생했습니다.",
          code: "FETCH_ERROR"
        },
        { status: 500 }
      );
    }

    // 데이터가 없는 경우
    if (!todos || todos.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          summary: period === "today" ? "오늘 등록된 할 일이 없습니다." : "이번 주 등록된 할 일이 없습니다.",
          urgentTasks: [],
          insights: [
            period === "today" 
              ? "새로운 할 일을 추가하여 하루를 계획해보세요!"
              : "이번 주 할 일을 추가하여 주간 계획을 세워보세요!"
          ],
          recommendations: [
            "AI 기반 할 일 생성 기능을 활용해보세요.",
            "우선순위를 설정하여 중요한 일부터 처리하세요."
          ],
          isEmpty: true
        }
      });
    }

    // API 키 확인
    if (!genAI.apiKey) {
      console.error("Gemini API 키가 설정되지 않았습니다.");
      return NextResponse.json(
        { 
          error: "AI 분석 서비스가 설정되지 않았습니다.",
          code: "SERVICE_NOT_CONFIGURED"
        },
        { status: 500 }
      );
    }

    // 통계 계산
    const totalTodos = todos.length;
    const completedTodos = todos.filter(t => t.is_completed).length;
    const completionRate = Math.round((completedTodos / totalTodos) * 100);
    
    const highPriorityTodos = todos.filter(t => t.priority === "high" && !t.is_completed);
    const urgentTodos = todos.filter(t => {
      if (!t.due_date || t.is_completed) return false;
      const dueDate = new Date(t.due_date);
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      return dueDate <= tomorrow;
    });

    // 카테고리별 분포
    const categoryCount: Record<string, number> = {};
    todos.forEach(t => {
      categoryCount[t.category] = (categoryCount[t.category] || 0) + 1;
    });

    // 시간대별 분포 (due_date 기준)
    const timeDistribution: Record<string, number> = {
      morning: 0, // 09:00-12:00
      afternoon: 0, // 12:00-18:00
      evening: 0, // 18:00-21:00
      night: 0, // 21:00-
    };
    
    todos.forEach(t => {
      if (!t.due_date) return;
      const hour = new Date(t.due_date).getHours();
      if (hour >= 9 && hour < 12) timeDistribution.morning++;
      else if (hour >= 12 && hour < 18) timeDistribution.afternoon++;
      else if (hour >= 18 && hour < 21) timeDistribution.evening++;
      else timeDistribution.night++;
    });

    // Gemini 모델 초기화
    const model = genAI.getGenerativeModel({ 
      model: "gemini-2.0-flash-exp",
      generationConfig: {
        temperature: 0.7,
        topP: 0.95,
        topK: 40,
        maxOutputTokens: 2048,
      },
    });

    const periodText = period === "today" ? "오늘" : "이번 주";

    // AI 분석 프롬프트
    const prompt = `당신은 생산성 코치입니다. 사용자의 할 일 목록을 분석하여 친근하고 유용한 인사이트를 제공해주세요.

**분석 기간**: ${periodText}
**기간**: ${start} ~ ${end}

**통계 데이터**:
- 전체 할 일: ${totalTodos}개
- 완료: ${completedTodos}개 (${completionRate}%)
- 미완료: ${totalTodos - completedTodos}개
- 높은 우선순위 미완료: ${highPriorityTodos.length}개
- 긴급 (내일까지 마감): ${urgentTodos.length}개

**카테고리 분포**:
${Object.entries(categoryCount).map(([cat, count]) => `- ${cat}: ${count}개`).join('\n')}

**시간대 분포**:
- 아침 (09:00-12:00): ${timeDistribution.morning}개
- 오후 (12:00-18:00): ${timeDistribution.afternoon}개
- 저녁 (18:00-21:00): ${timeDistribution.evening}개
- 밤 (21:00-): ${timeDistribution.night}개

**할 일 목록**:
${todos.slice(0, 20).map(t => `- [${t.is_completed ? '✓' : ' '}] ${t.title} (우선순위: ${t.priority}, 카테고리: ${t.category}${t.due_date ? ', 마감: ' + t.due_date : ''})`).join('\n')}
${todos.length > 20 ? `\n... 외 ${todos.length - 20}개` : ''}

**출력 형식** (반드시 JSON만 출력):
\`\`\`json
{
  "summary": "간결한 전체 요약 (1-2문장, 통계 포함)",
  "urgentTasks": ["긴급 할 일 제목 배열 (최대 3개)"],
  "insights": [
    "데이터 기반 인사이트 1 (시간대, 카테고리, 패턴 등)",
    "데이터 기반 인사이트 2",
    "데이터 기반 인사이트 3"
  ],
  "recommendations": [
    "실행 가능한 구체적 추천 1",
    "실행 가능한 구체적 추천 2",
    "실행 가능한 구체적 추천 3"
  ]
}
\`\`\`

**작성 가이드**:
1. **summary**: 완료율과 주요 현황을 포함한 한 문장 요약
2. **urgentTasks**: 실제 긴급한 할 일 제목만 포함 (없으면 빈 배열)
3. **insights**: 
   - 시간대별 업무 집중도 분석
   - 카테고리별 업무 분포 패턴
   - 완료율 기반 생산성 피드백
   - 마감일 관리 상태
4. **recommendations**:
   - 구체적이고 실행 가능한 조언
   - 우선순위 관리 팁
   - 시간 관리 개선 방안
   - 긍정적이고 동기부여되는 톤

**중요**: 
- 반드시 JSON만 출력하세요 (설명, 주석 제외)
- 한국어로 자연스럽고 친근하게 작성
- "~해요", "~네요" 등 부드러운 어투 사용
- 데이터에 기반한 구체적인 내용`;

    // AI 호출
    const result = await model.generateContent(prompt);
    const response = result.response;
    let responseText = response.text();

    // JSON 추출
    if (responseText.startsWith("```json")) {
      responseText = responseText.slice(7);
    }
    if (responseText.startsWith("```")) {
      responseText = responseText.slice(3);
    }
    if (responseText.endsWith("```")) {
      responseText = responseText.slice(0, -3);
    }
    responseText = responseText.trim();

    // JSON 파싱
    const analysis = JSON.parse(responseText);

    // 응답 데이터 검증 및 기본값 설정
    const validatedData = {
      summary: analysis.summary || `${periodText} 할 일 ${totalTodos}개 중 ${completedTodos}개 완료 (${completionRate}%)`,
      urgentTasks: Array.isArray(analysis.urgentTasks) ? analysis.urgentTasks.slice(0, 3) : [],
      insights: Array.isArray(analysis.insights) ? analysis.insights.slice(0, 5) : [],
      recommendations: Array.isArray(analysis.recommendations) ? analysis.recommendations.slice(0, 5) : [],
      statistics: {
        total: totalTodos,
        completed: completedTodos,
        completionRate,
        highPriority: highPriorityTodos.length,
        urgent: urgentTodos.length,
      },
      isEmpty: false
    };

    // 성공 응답
    return NextResponse.json({
      success: true,
      data: validatedData,
      metadata: {
        period,
        dateRange: { start, end },
        analyzedAt: new Date().toISOString(),
      }
    });

  } catch (error: any) {
    console.error("AI 분석 오류:", error);

    // 인증 오류
    if (error.message?.includes("JWT") || error.message?.includes("auth")) {
      return NextResponse.json(
        { 
          error: "인증이 만료되었습니다. 다시 로그인해주세요.",
          code: "AUTH_EXPIRED"
        },
        { status: 401 }
      );
    }

    // API 할당량 초과
    if (error.message?.includes("quota") || error.message?.includes("429")) {
      return NextResponse.json(
        { 
          error: "AI 분석 서비스 사용량이 초과되었습니다. 잠시 후 다시 시도해주세요.",
          code: "RATE_LIMIT_EXCEEDED"
        },
        { status: 429 }
      );
    }

    // JSON 파싱 오류
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { 
          error: "AI 분석 결과를 처리하는 중 오류가 발생했습니다.",
          code: "PARSE_ERROR"
        },
        { status: 500 }
      );
    }

    // 기타 오류
    return NextResponse.json(
      { 
        error: "AI 분석 중 오류가 발생했습니다. 다시 시도해주세요.",
        code: "ANALYSIS_ERROR",
        details: process.env.NODE_ENV === "development" ? error.message : undefined
      },
      { status: 500 }
    );
  }
}
