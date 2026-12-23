// 사주 (/saju): Persona 메뉴. 사주팔자를 비롯한 자기 탐색 기능을 카드 격자로 보여 준다.
// href 가 없는 카드는 아직 내용이 없어 "준비 중"으로 표시한다. 카드 사진이 준비되면 아이콘 자리를 이미지로 바꾼다.

import { ArrowUpRight, Brain, Briefcase, ChevronRight, Hash, HeartHandshake, Moon, ScrollText, Sparkles, Star, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";

const PERSONA_ITEMS: { title: string; description: string; icon: LucideIcon; href: string | null }[] = [
  { title: "사주팔자", description: "생년월일시 기반 운세 해석", icon: ScrollText, href: "/saju/manse" },
  { title: "성격 유형 검사", description: "설문 기반 성격 분류", icon: Users, href: null },
  { title: "AI 타로", description: "카드 추첨 및 상징 해석", icon: Sparkles, href: null },
  { title: "AI 궁합", description: "두 사람의 유형과 관계 탐색", icon: HeartHandshake, href: null },
  { title: "꿈 해몽", description: "꿈의 내용을 자연어로 해석", icon: Moon, href: null },
  { title: "수비학", description: "생년월일 기반 숫자 계산", icon: Hash, href: null },
  { title: "별자리 운세", description: "생일 기반 서양 별자리 해석", icon: Star, href: null },
  { title: "직업 유형 검사", description: "흥미와 관심사 기반 유형 탐색", icon: Briefcase, href: null },
  { title: "AI 성격 탐색", description: "질문과 답변을 통한 자기 탐색", icon: Brain, href: null },
];

export default function SajuPage() {
  return (
    <main className="flex-1 break-keep bg-muted/50 px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <nav aria-label="breadcrumb" className="flex items-center gap-1 text-xs text-foreground/60">
          <Link href="/" className="hover:text-foreground">
            홈
          </Link>
          <ChevronRight className="size-3" aria-hidden="true" />
          <span className="font-medium text-foreground">Persona</span>
        </nav>

        <h1 className="mt-6 text-3xl font-extrabold tracking-tight">Persona</h1>
        <p className="mt-1 text-sm text-foreground/70">사주팔자로 시작하는 AI 자기 탐색</p>

        <ul className="mt-6 grid gap-5 sm:grid-cols-2 md:grid-cols-3">
          {PERSONA_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.title} className="overflow-hidden rounded-xl bg-card shadow-[0_2px_12px_rgba(0,0,0,0.08)]">
                <div className="flex aspect-[3/2] items-center justify-center bg-gradient-to-b from-muted to-muted/40">
                  <Icon className="size-16 text-foreground/40" strokeWidth={1.25} aria-hidden="true" />
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-bold">{item.title}</h2>
                    {item.href ? (
                      <Link
                        href={item.href}
                        className="inline-flex items-center gap-1 rounded-full bg-foreground px-3 py-1 text-xs font-medium text-background transition-opacity hover:opacity-85"
                      >
                        시작하기
                        <ArrowUpRight className="size-3" aria-hidden="true" />
                      </Link>
                    ) : (
                      <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-foreground/60">준비 중</span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-foreground/70">{item.description}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
