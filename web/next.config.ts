import type { NextConfig } from "next";

// 교재용으로 설정을 최소로 유지합니다.
const nextConfig: NextConfig = {
  // 개발 서버만: 안드로이드 에뮬레이터 웹뷰(내 PC = 10.0.2.2)가 /embed 화면을 띄울 수 있게.
  // 기본은 localhost 밖에서 오는 개발용 요청을 막아서, 막히면 3D 가 "불러오는 중"에 멈춥니다. 배포(빌드)에는 영향 없음.
  allowedDevOrigins: ["10.0.2.2"],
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
