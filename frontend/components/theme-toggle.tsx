// 다크/라이트 모드 전환 버튼: <html>의 "dark" 클래스를 켜고 끄며, 선택을 브라우저에 저장한다 (기본: 다크)
"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

// <html>의 class 변화를 구독한다. 서버 렌더링 때는 기본값(다크)으로 그린다.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

export function ThemeToggle() {
  const isDark = useSyncExternalStore(
    subscribe,
    () => document.documentElement.classList.contains("dark"),
    () => true,
  );

  function toggleTheme() {
    const next = !isDark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      // 저장이 막힌 환경에서는 이번 방문 동안만 적용된다.
    }
  }

  const label = isDark ? "라이트 모드로 전환" : "다크 모드로 전환";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border text-foreground/75 transition-colors hover:bg-muted hover:text-foreground"
    >
      {isDark ? (
        <Sun className="size-[18px]" strokeWidth={1.75} />
      ) : (
        <Moon className="size-[18px]" strokeWidth={1.75} />
      )}
    </button>
  );
}
