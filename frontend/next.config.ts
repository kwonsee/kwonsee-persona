import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 개발 서버 왼쪽 아래 "N" 표시가 리모콘 버튼을 가려서 끈다 (배포 사이트에는 원래 안 나옴)
  devIndicators: false,
};

export default nextConfig;
