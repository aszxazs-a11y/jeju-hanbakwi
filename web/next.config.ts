import type { NextConfig } from "next";
import { securityHeaders } from "./src/lib/securityHeaders";

// 화면이 부르는 서버 주소(src/lib/api.ts 와 같은 규칙). CSP 의 연결 허락 목록에 넣습니다.
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
// 보안 머리글(CSP 등)은 배포(빌드)한 화면에만 붙입니다. 개발 서버는 화면을 바로 고쳐 주려고 eval 을 써서 CSP 와 맞지 않습니다.
const production = process.env.NODE_ENV === "production";

// 교재용으로 설정을 최소로 유지합니다.
const nextConfig: NextConfig = {
  // 개발 서버만: 안드로이드 에뮬레이터 웹뷰(내 PC = 10.0.2.2)가 /embed 화면을 띄울 수 있게.
  // 기본은 localhost 밖에서 오는 개발용 요청을 막아서, 막히면 3D 가 "불러오는 중"에 멈춥니다. 배포(빌드)에는 영향 없음.
  allowedDevOrigins: ["10.0.2.2"],
  // 응답에 "X-Powered-By: Next.js" 를 적지 않습니다(무엇으로 만들었는지 굳이 알리지 않음)
  poweredByHeader: false,
  // 보안 머리글(src/lib/securityHeaders.ts). /embed/… 는 앱이 틀로 띄우므로 따로.
  async headers() {
    if (!production) return [];
    return [
      { source: "/((?!embed/).*)", headers: securityHeaders(API_URL, false) },
      { source: "/embed/:path*", headers: securityHeaders(API_URL, true) },
    ];
  },
  // Tailwind CSS v4 를 Turbopack 에서 처리하는 설정 (create-next-app 이 만들어 준 그대로)
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
