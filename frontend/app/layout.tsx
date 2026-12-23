// 단독 실행용 루트 레이아웃: kwonsee 의 폰트·테마는 그대로 쓰고 헤더만 줄였다. kwonsee 로 병합하지 않는다.

import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import "../index.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });

export const metadata: Metadata = {
  title: "Persona",
  icons: {
    icon: [
      { url: "/favicon/favicon.ico", sizes: "any" },
      { url: "/favicon/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon/favicon-48x48.png", sizes: "48x48", type: "image/png" },
      { url: "/favicon/favicon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/favicon/favicon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon/favicon.ico",
    apple: { url: "/favicon/apple-touch-icon.png", sizes: "180x180" },
  },
};

// 저장된 테마 적용 (기본: 다크). 화면이 그려지기 전에 실행해 깜빡임을 막는다.
const themeScript = `try{if(localStorage.getItem("theme")==="light")document.documentElement.classList.remove("dark")}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`dark ${geist.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <div className="flex min-h-svh flex-col bg-background text-foreground">
          <header className="sticky top-0 z-40 flex shrink-0 items-center justify-between bg-background px-4 py-3 sm:px-6">
            <Link href="/saju" className="text-xl font-bold tracking-tight">
              Persona
            </Link>
            <ThemeToggle />
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
