import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";

/**
 * 이메일 인증 오류 페이지
 */
const AuthCodeErrorPage = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="bg-destructive/10 p-4 rounded-full">
              <AlertCircle className="h-12 w-12 text-destructive" />
            </div>
          </div>
          <CardTitle className="text-2xl">인증 오류</CardTitle>
          <CardDescription>
            이메일 인증에 실패했습니다.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <p className="text-sm text-muted-foreground">
            인증 링크가 만료되었거나 유효하지 않습니다.
            <br />
            다시 시도해주세요.
          </p>
        </CardContent>
        <CardFooter className="flex flex-col gap-2">
          <Link href="/signup" className="w-full">
            <Button className="w-full">회원가입 다시 하기</Button>
          </Link>
          <Link href="/login" className="w-full">
            <Button variant="outline" className="w-full">로그인 페이지로</Button>
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
};

export default AuthCodeErrorPage;
