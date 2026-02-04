import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";

/**
 * AI 기반 할 일 파싱 API
 * 자연어 입력을 구조화된 할 일 데이터로 변환합니다.
 */

// Gemini API 클라이언트 초기화
const genAI = new GoogleGenerativeAI(
  process.env.GOOGLE_GENERATIVE_AI_API_KEY || 
  process.env.GOOGLE_GENERATIVE_ALAPILKEY || 
  ""
);

/**
 * 입력 텍스트 전처리
 */
const preprocessText = (text: string): string => {
  // 1. 앞뒤 공백 제거
  let processed = text.trim();
  
  // 2. 연속된 공백을 하나로 통합
  processed = processed.replace(/\s+/g, ' ');
  
  // 3. 연속된 줄바꿈을 하나로 통합
  processed = processed.replace(/\n+/g, '\n');
  
  // 4. 특수 제어 문자 제거 (탭, 캐리지 리턴 등)
  processed = processed.replace(/[\t\r]/g, ' ');
  
  return processed;
};

/**
 * 텍스트에 유효한 문자가 포함되어 있는지 확인
 */
const hasValidContent = (text: string): boolean => {
  // 한글, 영문, 숫자가 최소 하나 이상 포함되어야 함
  const validCharRegex = /[가-힣a-zA-Z0-9]/;
  return validCharRegex.test(text);
};

/**
 * 날짜가 과거인지 확인
 */
const isPastDate = (dateString: string): boolean => {
  if (!dateString) return false;
  
  const inputDate = new Date(dateString);
  const today = new Date(getToday());
  today.setHours(0, 0, 0, 0);
  
  return inputDate < today;
};

/**
 * 제목 길이 조정
 */
const adjustTitle = (title: string, originalText: string): string => {
  if (!title || title.length < 2) {
    // 너무 짧은 제목은 원문의 처음 40자 사용
    return originalText.slice(0, 40).trim() || "할 일";
  }
  
  if (title.length > 100) {
    // 너무 긴 제목은 100자로 자르기
    return title.slice(0, 100).trim();
  }
  
  return title.trim();
};

/**
 * 날짜/시간 헬퍼 함수 (한국 시간 기준)
 */

// 한국 시간 Date 객체 반환
const getKoreaTime = () => {
  const now = new Date();
  const koreaOffset = 9 * 60; // UTC+9
  return new Date(now.getTime() + koreaOffset * 60 * 1000);
};

// 오늘 날짜 (YYYY-MM-DD)
const getToday = () => {
  return getKoreaTime().toISOString().split("T")[0];
};

// 내일 날짜 (YYYY-MM-DD)
const getTomorrow = () => {
  const tomorrow = getKoreaTime();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toISOString().split("T")[0];
};

// 모레 날짜 (YYYY-MM-DD)
const getDayAfterTomorrow = () => {
  const dayAfter = getKoreaTime();
  dayAfter.setDate(dayAfter.getDate() + 2);
  return dayAfter.toISOString().split("T")[0];
};

// 이번 주 특정 요일 (0=일요일, 1=월요일, ..., 6=토요일)
const getThisWeekDay = (targetDay: number) => {
  const today = getKoreaTime();
  const currentDay = today.getDay();
  const daysUntilTarget = (targetDay - currentDay + 7) % 7;
  
  if (daysUntilTarget === 0) {
    // 오늘이 목표 요일인 경우 다음 주로
    today.setDate(today.getDate() + 7);
  } else {
    today.setDate(today.getDate() + daysUntilTarget);
  }
  
  return today.toISOString().split("T")[0];
};

// 다음 주 특정 요일
const getNextWeekDay = (targetDay: number) => {
  const today = getKoreaTime();
  const currentDay = today.getDay();
  const daysUntilNextWeek = 7 - currentDay + targetDay;
  today.setDate(today.getDate() + daysUntilNextWeek);
  return today.toISOString().split("T")[0];
};

// 현재 시간 (HH:mm)
const getCurrentTime = () => {
  return getKoreaTime().toTimeString().slice(0, 5);
};

// 요일 이름 → 숫자 매핑
const getDayNumber = (dayName: string): number => {
  const dayMap: Record<string, number> = {
    '일요일': 0, '월요일': 1, '화요일': 2, '수요일': 3,
    '목요일': 4, '금요일': 5, '토요일': 6
  };
  return dayMap[dayName] || 1; // 기본값 월요일
};

/**
 * POST /api/ai/parse-todo
 * 자연어로 입력된 할 일을 파싱하여 구조화된 데이터로 반환
 */
export async function POST(request: NextRequest) {
  try {
    // 요청 본문 파싱
    let { text } = await request.json();

    // 1. 기본 타입 검증
    if (!text || typeof text !== "string") {
      return NextResponse.json(
        { 
          error: "올바른 텍스트를 입력해주세요.",
          code: "INVALID_TYPE"
        },
        { status: 400 }
      );
    }

    // 2. 전처리
    text = preprocessText(text);

    // 3. 빈 문자열 체크
    if (text.length === 0) {
      return NextResponse.json(
        { 
          error: "할 일 내용을 입력해주세요.",
          code: "EMPTY_INPUT"
        },
        { status: 400 }
      );
    }

    // 4. 최소 길이 체크 (2자)
    if (text.length < 2) {
      return NextResponse.json(
        { 
          error: "할 일 내용은 최소 2자 이상 입력해주세요.",
          code: "TOO_SHORT"
        },
        { status: 400 }
      );
    }

    // 5. 최대 길이 체크 (500자)
    if (text.length > 500) {
      return NextResponse.json(
        { 
          error: "입력 텍스트가 너무 깁니다. (최대 500자)",
          code: "TOO_LONG"
        },
        { status: 400 }
      );
    }

    // 6. 유효한 문자 포함 여부 체크
    if (!hasValidContent(text)) {
      return NextResponse.json(
        { 
          error: "유효한 내용을 입력해주세요. (한글, 영문, 숫자 포함 필요)",
          code: "INVALID_CONTENT"
        },
        { status: 400 }
      );
    }

    // 7. API 키 확인
    if (!genAI.apiKey) {
      console.error("Gemini API 키가 설정되지 않았습니다.");
      return NextResponse.json(
        { 
          error: "AI 서비스가 설정되지 않았습니다. 관리자에게 문의해주세요.",
          code: "SERVICE_NOT_CONFIGURED"
        },
        { status: 500 }
      );
    }

    // Gemini 모델 초기화
    const model = genAI.getGenerativeModel({ 
      model: "gemini-2.0-flash-exp",
      generationConfig: {
        temperature: 0.3,
        topP: 0.95,
        topK: 40,
        maxOutputTokens: 1024,
      },
    });

    const today = getToday();
    const tomorrow = getTomorrow();
    const dayAfterTomorrow = getDayAfterTomorrow();
    const currentTime = getCurrentTime();
    
    // 이번 주/다음 주 주요 요일
    const thisFriday = getThisWeekDay(5);
    const nextMonday = getNextWeekDay(1);

    // 프롬프트 작성
    const prompt = `당신은 할 일 관리 AI 도우미입니다. 사용자가 입력한 자연어를 정확하게 분석하여 구조화된 할 일 데이터로 변환해주세요.

**현재 정보**:
- 오늘 날짜: ${today}
- 내일 날짜: ${tomorrow}
- 모레 날짜: ${dayAfterTomorrow}
- 이번 주 금요일: ${thisFriday}
- 다음 주 월요일: ${nextMonday}
- 현재 시간: ${currentTime}

**사용자 입력**: "${text}"

**출력 형식** (반드시 JSON만 출력):
\`\`\`json
{
  "title": "할 일 제목 (핵심만, 40자 이내)",
  "description": "상세 설명 (선택사항, 없으면 null)",
  "due_date": "마감일 (YYYY-MM-DD, 없으면 null)",
  "due_time": "마감 시간 (HH:mm, 없으면 '09:00')",
  "priority": "우선순위 ('high' | 'medium' | 'low')",
  "category": "카테고리 ('work' | 'personal' | 'health' | 'study' | 'etc')"
}
\`\`\`

**필수 파싱 규칙**:

📅 **1. 날짜 처리 규칙** (정확히 매칭):
- "오늘" → ${today}
- "내일" → ${tomorrow}
- "모레" → ${dayAfterTomorrow}
- "이번 주 금요일", "금요일" → ${thisFriday}
- "다음 주 월요일" → ${nextMonday}
- "이번 주 [요일]" → 가장 가까운 해당 요일
- "다음 주 [요일]" → 다음 주의 해당 요일
- 날짜 언급 없음 → null

⏰ **2. 시간 처리 규칙** (정확히 매칭):
- "아침" → "09:00"
- "점심" → "12:00"
- "오후" (구체적 시간 없음) → "14:00"
- "저녁" → "18:00"
- "밤" → "21:00"
- "오전 10시", "10시" → "10:00"
- "오후 3시", "15시" → "15:00"
- "오후 2시 30분" → "14:30"
- 시간 언급 없음 → "09:00"

⭐ **3. 우선순위 키워드** (정확히 매칭):
- **high**: "급하게", "중요한", "중요", "빨리", "꼭", "반드시", "긴급", "시급", "ASAP"
- **medium**: "보통", "적당히", "일반", 키워드 없음 (기본값)
- **low**: "여유롭게", "천천히", "언젠가", "나중에", "틈날 때"

🏷️ **4. 카테고리 키워드** (정확히 매칭):
- **work**: "회의", "미팅", "보고서", "프로젝트", "업무", "팀", "발표", "기획"
- **personal**: "쇼핑", "장보기", "친구", "가족", "개인", "약속", "생일"
- **health**: "운동", "헬스", "요가", "병원", "건강", "검진", "다이어트", "산책"
- **study**: "공부", "학습", "책", "강의", "수업", "시험", "복습"
- **etc**: 위 카테고리에 해당하지 않는 모든 것

📋 **5. 제목 추출 규칙**:
- 핵심 동사와 명사만 추출
- "급하게", "중요한", "빨리" 등 우선순위 키워드 제거
- "오늘", "내일" 등 날짜/시간 키워드 제거
- 40자 이내로 간결하게

**출력 예시**:

입력: "내일 오후 3시까지 중요한 팀 회의 준비하기"
출력:
\`\`\`json
{
  "title": "팀 회의 준비",
  "description": null,
  "due_date": "${tomorrow}",
  "due_time": "15:00",
  "priority": "high",
  "category": "work"
}
\`\`\`

입력: "이번 주 금요일 저녁에 친구들과 저녁 약속"
출력:
\`\`\`json
{
  "title": "친구들과 저녁 약속",
  "description": null,
  "due_date": "${thisFriday}",
  "due_time": "18:00",
  "priority": "medium",
  "category": "personal"
}
\`\`\`

입력: "모레 아침에 병원 검진 받기"
출력:
\`\`\`json
{
  "title": "병원 검진",
  "description": null,
  "due_date": "${dayAfterTomorrow}",
  "due_time": "09:00",
  "priority": "medium",
  "category": "health"
}
\`\`\`

**중요**: 
- JSON만 출력하세요. 설명, 주석, 마크다운 코드 블록 없이 순수 JSON만 반환하세요.
- 모든 규칙을 정확히 따라주세요.
- 날짜는 반드시 YYYY-MM-DD 형식이어야 합니다.
- 시간은 반드시 HH:mm 형식이어야 합니다.`;

    // AI 호출
    const result = await model.generateContent(prompt);
    const response = result.response;
    const responseText = response.text();

    // JSON 추출 (코드 블록 제거)
    let jsonText = responseText.trim();
    if (jsonText.startsWith("```json")) {
      jsonText = jsonText.slice(7);
    }
    if (jsonText.startsWith("```")) {
      jsonText = jsonText.slice(3);
    }
    if (jsonText.endsWith("```")) {
      jsonText = jsonText.slice(0, -3);
    }
    jsonText = jsonText.trim();

    // JSON 파싱
    const parsedData = JSON.parse(jsonText);

    // 후처리 및 데이터 검증
    
    // 1. 제목 조정
    const title = adjustTitle(parsedData.title, text);
    
    // 2. 설명 처리
    const description = parsedData.description?.trim() || null;
    if (description && description.length > 500) {
      // 설명이 너무 길면 500자로 자르기
      parsedData.description = description.slice(0, 500);
    }
    
    // 3. 날짜 검증
    let dueDate = parsedData.due_date || null;
    if (dueDate) {
      // 날짜 형식 검증 (YYYY-MM-DD)
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(dueDate)) {
        console.warn("잘못된 날짜 형식:", dueDate);
        dueDate = null;
      } else if (isPastDate(dueDate)) {
        // 과거 날짜는 오늘로 조정
        console.warn("과거 날짜 감지, 오늘로 조정:", dueDate);
        dueDate = getToday();
      }
    }
    
    // 4. 시간 검증 (HH:mm 형식)
    let dueTime = parsedData.due_time || "09:00";
    const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(dueTime)) {
      console.warn("잘못된 시간 형식:", dueTime);
      dueTime = "09:00";
    }
    
    // 5. 우선순위 검증
    const priority = ["high", "medium", "low"].includes(parsedData.priority)
      ? parsedData.priority
      : "medium";
    
    // 6. 카테고리 검증
    const category = ["work", "personal", "health", "study", "etc"].includes(parsedData.category)
      ? parsedData.category
      : "etc";

    // 최종 검증된 데이터
    const validatedData = {
      title,
      description: parsedData.description?.trim() || null,
      due_date: dueDate,
      due_time: dueTime,
      priority,
      category,
    };

    // 성공 응답
    return NextResponse.json({
      success: true,
      data: validatedData,
      metadata: {
        original_text: text,
        processed_at: new Date().toISOString(),
      }
    });
  } catch (error: any) {
    console.error("AI 파싱 오류:", error);

    // 1. JSON 요청 파싱 오류
    if (error.message?.includes("JSON") || error instanceof SyntaxError) {
      return NextResponse.json(
        { 
          error: "요청 형식이 올바르지 않습니다.",
          code: "INVALID_REQUEST_FORMAT"
        },
        { status: 400 }
      );
    }

    // 2. API 키 오류
    if (error.message?.includes("API_KEY") || error.message?.includes("API key")) {
      return NextResponse.json(
        { 
          error: "AI 서비스 인증에 실패했습니다. 관리자에게 문의해주세요.",
          code: "AUTH_FAILED"
        },
        { status: 500 }
      );
    }

    // 3. 할당량 초과 오류 (429)
    if (error.message?.includes("quota") || 
        error.message?.includes("rate limit") ||
        error.message?.includes("429")) {
      return NextResponse.json(
        { 
          error: "AI 서비스 사용량이 초과되었습니다. 잠시 후 다시 시도해주세요.",
          code: "RATE_LIMIT_EXCEEDED",
          retry_after: 60 // 60초 후 재시도
        },
        { status: 429 }
      );
    }

    // 4. 타임아웃 오류
    if (error.message?.includes("timeout") || error.message?.includes("ETIMEDOUT")) {
      return NextResponse.json(
        { 
          error: "AI 응답 시간이 초과되었습니다. 다시 시도해주세요.",
          code: "TIMEOUT"
        },
        { status: 504 }
      );
    }

    // 5. 네트워크 오류
    if (error.message?.includes("fetch") || 
        error.message?.includes("network") ||
        error.message?.includes("ECONNREFUSED")) {
      return NextResponse.json(
        { 
          error: "네트워크 연결을 확인해주세요.",
          code: "NETWORK_ERROR"
        },
        { status: 503 }
      );
    }

    // 6. AI 모델 오류
    if (error.message?.includes("model") || error.message?.includes("generation")) {
      return NextResponse.json(
        { 
          error: "AI가 할 일을 생성하지 못했습니다. 입력을 다시 확인해주세요.",
          code: "AI_GENERATION_FAILED"
        },
        { status: 500 }
      );
    }

    // 7. JSON 파싱 오류 (AI 응답)
    if (error instanceof SyntaxError && error.message?.includes("JSON")) {
      return NextResponse.json(
        { 
          error: "AI 응답을 처리하는 중 오류가 발생했습니다. 다시 시도해주세요.",
          code: "RESPONSE_PARSE_ERROR"
        },
        { status: 500 }
      );
    }

    // 8. 기타 예상치 못한 오류
    return NextResponse.json(
      { 
        error: "할 일 생성 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
        code: "INTERNAL_ERROR",
        details: process.env.NODE_ENV === "development" ? error.message : undefined
      },
      { status: 500 }
    );
  }
}
