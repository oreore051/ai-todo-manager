"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, ListTodo, Mail, Lock, AlertCircle } from "lucide-react";

/**
 * 로그인 페이지 컴포넌트
 * Supabase Auth를 사용한 이메일/비밀번호 인증
 */
const LoginPage = () => {
  const router = useRouter();
  const supabase = createClient();
  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [error, setError] = useState("");

  /**
   * 이미 로그인된 사용자는 메인 페이지로 리다이렉트
   */
  useEffect(() => {
    const checkUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        // 이미 로그인된 경우 메인 페이지로 리다이렉트
        router.push("/");
      }
      setIsCheckingAuth(false);
    };

    checkUser();
  }, [router, supabase]);

  /**
   * 이메일 유효성 검사
   */
  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  /**
   * 폼 유효성 검사
   */
  const validateForm = (): boolean => {
    if (!email.trim()) {
      setError("이메일을 입력해주세요.");
      return false;
    }

    if (!validateEmail(email)) {
      setError("올바른 이메일 형식이 아닙니다.");
      return false;
    }

    if (!password) {
      setError("비밀번호를 입력해주세요.");
      return false;
    }

    if (password.length < 6) {
      setError("비밀번호는 최소 6자 이상이어야 합니다.");
      return false;
    }

    return true;
  };

  /**
   * Supabase 에러를 사용자 친화적인 한글 메시지로 변환
   */
  const getErrorMessage = (error: any): string => {
    const errorMessage = error?.message?.toLowerCase() || "";

    // 인증 실패
    if (errorMessage.includes("invalid login credentials") || errorMessage.includes("invalid credentials")) {
      return "이메일 또는 비밀번호가 올바르지 않습니다.";
    }

    // 이메일 미인증
    if (errorMessage.includes("email not confirmed")) {
      return "이메일 인증이 필요합니다. 이메일 인증 링크를 확인해주세요.";
    }

    // 계정 비활성화
    if (errorMessage.includes("user not found")) {
      return "존재하지 않는 계정입니다. 회원가입을 먼저 진행해주세요.";
    }

    // 너무 많은 요청
    if (errorMessage.includes("too many requests")) {
      return "너무 많은 로그인 시도가 있었습니다. 잠시 후 다시 시도해주세요.";
    }

    // 네트워크 오류
    if (errorMessage.includes("network") || errorMessage.includes("fetch")) {
      return "네트워크 연결을 확인해주세요.";
    }

    // 기타 오류
    return "로그인 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.";
  };

  /**
   * 로그인 처리
   */
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // 폼 유효성 검사
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      // Supabase 로그인 호출
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      // 로그인 오류 처리
      if (signInError) {
        throw signInError;
      }

      // 로그인 성공
      console.log("로그인 성공:", data.user?.email);

      // 메인 페이지로 리다이렉트
      router.push("/");
      router.refresh();
    } catch (error: any) {
      console.error("로그인 오류:", error);
      setError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * 소셜 로그인 처리 (확장 기능)
   */
  const handleSocialLogin = async (provider: "google" | "github") => {
    setIsLoading(true);
    setError("");

    try {
      // TODO: Supabase OAuth 로그인 구현
      // const { data, error } = await supabase.auth.signInWithOAuth({
      //   provider,
      // });
      
      console.log(`${provider} 로그인 시도`);
      await new Promise((resolve) => setTimeout(resolve, 500));
      alert(`${provider} 로그인 기능은 추후 추가될 예정입니다.`);
    } catch (error) {
      console.error("소셜 로그인 오류:", error);
      setError("소셜 로그인에 실패했습니다. 다시 시도해주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  // 인증 체크 중 로딩 화면
  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">로그인 확인 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-4">
      <div className="w-full max-w-md">
        {/* 로고 및 서비스 소개 */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="bg-primary text-primary-foreground p-4 rounded-2xl shadow-lg">
              <ListTodo className="h-12 w-12" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Smart AI Todo List
          </h1>
          <p className="text-muted-foreground">
            AI가 도와주는 스마트한 할 일 관리
          </p>
        </div>

        {/* 로그인 카드 */}
        <Card className="shadow-xl">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-center">
              로그인
            </CardTitle>
            <CardDescription className="text-center">
              이메일과 비밀번호를 입력하여 로그인하세요
            </CardDescription>
          </CardHeader>

          <form onSubmit={handleLogin}>
            <CardContent className="space-y-4">
              {/* 에러 메시지 */}
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {/* 이메일 입력 */}
              <div className="space-y-2">
                <Label htmlFor="email">이메일</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError("");
                    }}
                    disabled={isLoading}
                    className="pl-10"
                    autoComplete="email"
                  />
                </div>
              </div>

              {/* 비밀번호 입력 */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">비밀번호</Label>
                  <Link
                    href="/forgot-password"
                    className="text-sm text-primary hover:underline"
                    tabIndex={-1}
                  >
                    비밀번호 찾기
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError("");
                    }}
                    disabled={isLoading}
                    className="pl-10"
                    autoComplete="current-password"
                  />
                </div>
              </div>

              {/* 로그인 버튼 */}
              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
                size="lg"
              >
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                로그인
              </Button>

              {/* 구분선 */}
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">
                    또는
                  </span>
                </div>
              </div>

              {/* 소셜 로그인 버튼 (선택사항) */}
              <div className="grid grid-cols-2 gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleSocialLogin("google")}
                  disabled={isLoading}
                >
                  <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    />
                  </svg>
                  Google
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleSocialLogin("github")}
                  disabled={isLoading}
                >
                  <svg className="mr-2 h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                  </svg>
                  GitHub
                </Button>
              </div>
            </CardContent>

            <CardFooter className="flex flex-col space-y-4">
              {/* 회원가입 링크 */}
              <div className="text-sm text-center text-muted-foreground">
                계정이 없으신가요?{" "}
                <Link
                  href="/signup"
                  className="text-primary font-semibold hover:underline"
                >
                  회원가입
                </Link>
              </div>

              {/* 서비스 소개 */}
              <div className="text-xs text-center text-muted-foreground border-t pt-4">
                <p className="mb-1">🤖 AI 기반 자동 할 일 생성</p>
                <p>📊 스마트한 업무 분석 및 요약</p>
              </div>
            </CardFooter>
          </form>
        </Card>

        {/* 푸터 */}
        <div className="text-center mt-6 text-sm text-muted-foreground">
          <p>© 2026 Smart AI Todo List. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
