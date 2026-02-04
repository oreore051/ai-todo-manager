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
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, ListTodo, Mail, Lock, User, AlertCircle, CheckCircle2 } from "lucide-react";

/**
 * 회원가입 페이지 컴포넌트
 * Supabase Auth를 사용한 이메일/비밀번호 기반 회원가입
 */
const SignupPage = () => {
  const router = useRouter();
  const supabase = createClient();
  
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  /**
   * 이미 로그인된 사용자는 메인 페이지로 리다이렉트
   */
  useEffect(() => {
    const checkUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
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
   * 비밀번호 강도 검사
   */
  const validatePasswordStrength = (password: string): string | null => {
    if (password.length < 8) {
      return "비밀번호는 최소 8자 이상이어야 합니다.";
    }
    if (!/[A-Z]/.test(password)) {
      return "비밀번호에 대문자가 포함되어야 합니다.";
    }
    if (!/[a-z]/.test(password)) {
      return "비밀번호에 소문자가 포함되어야 합니다.";
    }
    if (!/[0-9]/.test(password)) {
      return "비밀번호에 숫자가 포함되어야 합니다.";
    }
    return null;
  };

  /**
   * 폼 유효성 검사
   */
  const validateForm = (): boolean => {
    if (!name.trim()) {
      setError("이름을 입력해주세요.");
      return false;
    }

    if (name.length < 2) {
      setError("이름은 최소 2자 이상이어야 합니다.");
      return false;
    }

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

    const passwordError = validatePasswordStrength(password);
    if (passwordError) {
      setError(passwordError);
      return false;
    }

    if (password !== confirmPassword) {
      setError("비밀번호가 일치하지 않습니다.");
      return false;
    }

    if (!agreeToTerms) {
      setError("서비스 이용약관에 동의해주세요.");
      return false;
    }

    return true;
  };

  /**
   * Supabase 에러를 사용자 친화적인 한글 메시지로 변환
   */
  const getErrorMessage = (error: any): string => {
    const errorMessage = error?.message?.toLowerCase() || "";

    // 이메일 관련 오류
    if (errorMessage.includes("already registered") || errorMessage.includes("already exists")) {
      return "이미 가입된 이메일 주소입니다. 로그인 페이지로 이동해주세요.";
    }
    if (errorMessage.includes("invalid email")) {
      return "올바른 이메일 형식이 아닙니다.";
    }

    // 비밀번호 관련 오류
    if (errorMessage.includes("password") && errorMessage.includes("short")) {
      return "비밀번호는 최소 6자 이상이어야 합니다.";
    }
    if (errorMessage.includes("password") && errorMessage.includes("weak")) {
      return "비밀번호가 너무 약합니다. 더 강력한 비밀번호를 사용해주세요.";
    }

    // 네트워크 오류
    if (errorMessage.includes("network") || errorMessage.includes("fetch")) {
      return "네트워크 연결을 확인해주세요.";
    }

    // 기타 오류
    return "회원가입 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.";
  };

  /**
   * 회원가입 처리
   */
  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    // 폼 유효성 검사
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      // Supabase 회원가입 호출
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name, // user_metadata에 이름 저장
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      // 회원가입 오류 처리
      if (signUpError) {
        throw signUpError;
      }

      // 회원가입 성공
      console.log("회원가입 성공:", data.user?.email);

      // 이메일 인증 안내 화면으로 전환
      setSuccess(true);
    } catch (error: any) {
      console.error("회원가입 오류:", error);
      setError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * 인증 체크 중 로딩 화면
   */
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

  /**
   * 성공 화면
   */
  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-4">
        <Card className="w-full max-w-md shadow-xl">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="bg-green-100 dark:bg-green-900 p-4 rounded-full">
                <CheckCircle2 className="h-12 w-12 text-green-600 dark:text-green-400" />
              </div>
            </div>
            <CardTitle className="text-2xl">회원가입 완료!</CardTitle>
            <CardDescription>
              이메일 인증 링크가 발송되었습니다.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-sm text-muted-foreground">
              <strong>{email}</strong>로 인증 메일이 전송되었습니다.
              <br />
              메일함을 확인하여 이메일 인증을 완료해주세요.
            </p>
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs">
                메일이 오지 않았다면 스팸함을 확인해주세요.
              </AlertDescription>
            </Alert>
          </CardContent>
          <CardFooter className="flex justify-center">
            <Link href="/login">
              <Button>로그인 페이지로 이동</Button>
            </Link>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-4">
      <div className="w-full max-w-md">
        {/* 로고 */}
        <div className="text-center mb-8">
          <Link href="/login">
            <div className="flex justify-center mb-4 cursor-pointer">
              <div className="bg-primary text-primary-foreground p-4 rounded-2xl shadow-lg hover:shadow-xl transition-shadow">
                <ListTodo className="h-12 w-12" />
              </div>
            </div>
          </Link>
          <h1 className="text-3xl font-bold text-foreground mb-2">
            회원가입
          </h1>
          <p className="text-muted-foreground">
            Smart AI Todo List와 함께 시작하세요
          </p>
        </div>

        {/* 회원가입 카드 */}
        <Card className="shadow-xl">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-center">
              계정 만들기
            </CardTitle>
            <CardDescription className="text-center">
              필수 정보를 입력하여 가입하세요
            </CardDescription>
          </CardHeader>

          <form onSubmit={handleSignup}>
            <CardContent className="space-y-4">
              {/* 에러 메시지 */}
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {/* 이름 입력 */}
              <div className="space-y-2">
                <Label htmlFor="name">이름</Label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="name"
                    type="text"
                    placeholder="홍길동"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setError("");
                    }}
                    disabled={isLoading}
                    className="pl-10"
                    autoComplete="name"
                  />
                </div>
              </div>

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
                <Label htmlFor="password">비밀번호</Label>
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
                    autoComplete="new-password"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  8자 이상, 대소문자 및 숫자 포함
                </p>
              </div>

              {/* 비밀번호 확인 */}
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">비밀번호 확인</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setError("");
                    }}
                    disabled={isLoading}
                    className="pl-10"
                    autoComplete="new-password"
                  />
                </div>
              </div>

              {/* 약관 동의 */}
              <div className="flex items-start space-x-2">
                <Checkbox
                  id="terms"
                  checked={agreeToTerms}
                  onCheckedChange={(checked) => {
                    setAgreeToTerms(checked as boolean);
                    setError("");
                  }}
                  disabled={isLoading}
                />
                <label
                  htmlFor="terms"
                  className="text-sm text-muted-foreground leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                >
                  <Link href="/terms" className="text-primary hover:underline">
                    서비스 이용약관
                  </Link>
                  {" "}및{" "}
                  <Link href="/privacy" className="text-primary hover:underline">
                    개인정보 처리방침
                  </Link>
                  에 동의합니다.
                </label>
              </div>

              {/* 회원가입 버튼 */}
              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
                size="lg"
              >
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                회원가입
              </Button>
            </CardContent>

            <CardFooter className="flex flex-col space-y-4">
              {/* 로그인 링크 */}
              <div className="text-sm text-center text-muted-foreground">
                이미 계정이 있으신가요?{" "}
                <Link
                  href="/login"
                  className="text-primary font-semibold hover:underline"
                >
                  로그인
                </Link>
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

export default SignupPage;
