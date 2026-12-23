# Frontend Agent Harness (Karpathy Guidelines)

프론트엔드(`frontend/`)의 모든 작업은 아래 **데이터 흐름 불변 계약(Fail-Closed)**, **카파시(Karpathy) 4원칙**, 그리고 **자동 검증 하네스**를 모두 통과해야만 성공으로 인정한다. **백엔드를 거쳐 지나가지 않는 모든 경우(코드·동작·검증)는 무조건 실패(FAIL)로 처리한다.**

**기술 스택**: Next.js(App Router, `app/*`) · Zustand(`stores/*`) · shadcn/ui(`components/ui/*`)만 쓴다. Vite·다른 상태 관리·다른 UI 라이브러리를 추가하지 않는다. shadcn CLI로 추가한 컴포넌트가 `from "cn"`을 넣으면 `from "@/lib/utils"`로 바꾼다.

---

## 1. 아키텍처 불변 계약: Backend-Only Supabase Gateway (Fail-Closed)

프론트엔드에서 입력된 모든 데이터는 반드시 백엔드(`backend/main.py`, `http://127.0.0.1:8080`)를 거쳐 Supabase로 전달되고, Supabase의 결과 역시 반드시 백엔드를 거쳐 검증·가공된 뒤 프론트엔드로 출력되어야 한다.

```text
[Frontend 입력] ──▶ [Backend API (FastAPI)] ──▶ [Supabase]
[Frontend 출력] ◀── [Backend API (FastAPI)] ◀── [Supabase]

※ 위 경로를 거치지 않는 모든 입력·출력·인증은 예외 없이 실패(FAIL) 처리한다.
```

### 필수 준수 및 실패(FAIL) 기준
- **MUST (입력 경유)**: 로그인·질의·저장·수정·삭제 등 프론트엔드의 모든 입력 데이터는 백엔드 엔드포인트로만 전송한다. 백엔드 주소는 `lib/api.ts`(`apiUrl`/`apiGet`)에서만 정하며, 배포에서는 `NEXT_PUBLIC_API_BASE_URL`, 로컬에서는 `http://127.0.0.1:8080`을 쓴다. 컴포넌트에 주소를 하드코딩하지 않는다.
- **MUST (출력 경유)**: 화면 출력 및 상태 전환(예: 로그인 성공 후 채팅 진입)은 백엔드가 반환한 검증 응답(`response.ok === true` 및 백엔드 발급 `access_token`·`user.id` 등 명시적 성공 데이터)을 통해서만 허용한다.
- **FAIL 조건 (백엔드 미경유 시 무조건 실패)**:
  1. 백엔드 서버 미연결, 타임아웃, `4xx`/`5xx` 또는 유효한 백엔드 성공 응답이 없는 경우 → **반드시 실패 상태를 유지하고 성공 화면/출력을 차단한다.**
  2. 프론트엔드에서 Supabase로 직접 입력·조회·인증(`@supabase/supabase-js`, `supabase.co` URL, `SUPABASE_*` 키, `ANON_KEY`, `PUBLISHABLE_KEY`, `SERVICE_ROLE_KEY`)을 시도하는 코드가 1건이라도 있는 경우 → **하네스 실패(FAIL).**
  3. `http://127.0.0.1:8080/` 외의 외부 API/직접 DB/프론트 단독 목업 승인으로 우회하는 `fetch` 또는 상태 전환 로직이 있는 경우 → **하네스 실패(FAIL).**

```ts
// FAIL: 백엔드를 거치지 않은 직접 호출 또는 프론트 단독 성공 처리
fetch("https://xxx.supabase.co/auth/v1/token?grant_type=password", ...)
login({ accessToken: "mock", userId: "local" }) // 스토어에 가짜 세션 저장

// PASS: 반드시 lib/api.ts 의 apiUrl()로 백엔드를 거치고, 백엔드 승인 응답이 있을 때만 성공 처리
const response = await fetch(apiUrl("/login"), {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password }),
})
if (!response.ok || data.ok !== true || !data.access_token || !data.user?.id) {
  // 백엔드를 거친 승인이 아니면 실패 처리
  return
}
login({ accessToken: data.access_token, userId: data.user.id }) // stores/session-store.ts
```

---

## 2. 카파시 4원칙 (Karpathy Principles)

1. **Think Before Coding (구현 전 사고)**
   - 가정을 숨기지 말고 명시한다. 백엔드 엔드포인트나 요청/응답 계약이 불명확하면 추측으로 프론트 단독 우회를 만들지 말고 먼저 확인한다.
   - 구현 전 "이 데이터가 백엔드를 거쳐 입력되고 백엔드를 거쳐 출력되는가? 백엔드를 거치지 않으면 실패하는가?"를 먼저 검증한다.
   - 더 단순한 구조가 있으면 과잉 설계 전에 제안한다.
2. **Simplicity First (단순성 우선)**
   - 요청된 기능에 필요한 최소한의 코드만 작성한다.
   - 한 번만 쓰이는 추상화, 불필요한 상태 관리 라이브러리, 요청되지 않은 옵션·설정·방어 코드를 추가하지 않는다.
   - 기존 구조(`app/*` 라우트, `components/*`, `components/ui/*`(shadcn), `stores/*`(Zustand))를 우선 재사용한다.
3. **Surgical Changes (외과적 최소 변경)**
   - 현재 요청과 직접 관련된 파일과 영역만 수정한다.
   - 무관한 기존 코드·스타일·주석을 임의로 리팩터링하지 않는다.
   - 본인 수정으로 인해 사용되지 않게 된 import·변수·함수만 정리한다.
4. **Goal-Driven Execution (목표 기반 실행 및 검증)**
   - 작업 전 성공/실패 기준을 명확히 두고, 작업 후 아래 검증 하네스를 직접 실행해 1개라도 실패하면 완료로 보고하지 않는다.

---

## 3. 자동 검증 하네스 (하나라도 어기면 FAIL)

프론트엔드 수정 후 아래 PowerShell 검증을 실행하며, **하나라도 실패(`exit 1`)하면 작업은 실패(FAIL)로 판정한다.**

```powershell
# 1) Supabase 직접 참조 검사 (1건이라도 검출되면 FAIL)
#    예외: components/remote-nav.tsx 의 Supabase 홈페이지 외부 링크(https://supabase.com/) 1줄만 허용
$files = Get-ChildItem -Path . -Include *.ts,*.tsx,*.json,*.css,*.html -Recurse | Where-Object { $_.FullName -notmatch '\\node_modules\\' }
$supabaseHits = Select-String -Path $files -Pattern "supabase" -SimpleMatch | Where-Object {
  -not ($_.Path -match '\\components\\remote-nav\.tsx$' -and $_.Line -match '^\s*\{ label: "Supabase", href: "https://supabase\.com/", domain: "supabase\.com" \},\s*$')
}
if ($supabaseHits) { Write-Error "FAIL: 프론트엔드 내 Supabase 직접 참조 발견"; $supabaseHits; exit 1 }

# 2) 백엔드 미경유 fetch 검사 (lib/api.ts 의 apiUrl() 을 거치지 않는 fetch가 있으면 FAIL)
$badFetch = Select-String -Path $files -Pattern "fetch\(" | Where-Object { $_.Line -notmatch "fetch\(apiUrl\(" }
if ($badFetch) { Write-Error "FAIL: 백엔드를 거치지 않는 fetch 발견"; $badFetch; exit 1 }

# 3) TypeScript 타입 체크 및 Next.js 프로덕션 빌드 (실패 시 FAIL)
npm run build
if ($LASTEXITCODE -ne 0) { Write-Error "FAIL: 빌드 또는 타입 체크 실패"; exit 1 }
```

### 최종 판정 체크리스트
- [ ] 프론트엔드 입력 → `http://127.0.0.1:8080/*` 백엔드 경유 확인
- [ ] 백엔드 응답 → 프론트엔드 출력 경유 확인 (미연결·오류·미승인 시 반드시 실패 처리)
- [ ] `supabase` 직접 참조 `0`건 확인 (`components/remote-nav.tsx`의 홈페이지 링크 1줄만 예외, `FAIL` 시 중단)
- [ ] `apiUrl()`을 거치지 않는 `fetch(` 호출 `0`건 확인 (`FAIL` 시 중단)
- [ ] `npm run build` (`next build`, 타입 검사 포함) 통과 확인

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
