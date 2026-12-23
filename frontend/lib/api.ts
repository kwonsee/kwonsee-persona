// 백엔드 API 주소: 배포에서는 NEXT_PUBLIC_API_BASE_URL(Vercel 환경변수), 로컬에서는 127.0.0.1:8080
export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8080"
).replace(/\/+$/, "");

export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

export function apiGet(path: string): Promise<Response> {
  return fetch(apiUrl(path));
}
