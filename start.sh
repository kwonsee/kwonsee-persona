#!/usr/bin/env bash
# persona 개발 서버 동시 실행
#   백엔드 : backend/.venv + uvicorn → http://127.0.0.1:8080
#   프론트 : npm run dev (next)      → http://localhost:5173
# 실행: .\start (Windows) 또는 bash start.sh   종료: Ctrl+C
set -u
set -m   # 서버마다 별도 프로세스 그룹 → 종료 시 하위 프로세스까지 정리

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACK_PORT=8080
FRONT_PORT=5173

# 1) 포트 확인: kwonsee 와 같은 포트를 쓰므로 동시에 켤 수 없다
for port in "$BACK_PORT" "$FRONT_PORT"; do
  if (exec 3<>"/dev/tcp/127.0.0.1/$port") 2>/dev/null; then
    echo "[start] $port 포트가 이미 사용 중입니다. kwonsee 등 다른 서버를 끄고 다시 실행하세요."
    exit 1
  fi
done

# 2) 처음 실행이면 가상환경·패키지를 만든다
VENV="$ROOT/backend/.venv"
if [ ! -d "$VENV" ]; then
  PYTHON="$(command -v python3.13 || command -v python || command -v python3)"
  echo "[start] 백엔드 가상환경 생성"
  "$PYTHON" -m venv "$VENV" || exit 1
fi
if [ -d "$VENV/Scripts" ]; then PY="$VENV/Scripts/python"; else PY="$VENV/bin/python"; fi
echo "[start] 백엔드 패키지 확인 (requirements.txt)"
"$PY" -m pip install -q --disable-pip-version-check -r "$ROOT/backend/requirements.txt" || exit 1
if [ ! -d "$ROOT/frontend/node_modules" ]; then
  echo "[start] 프론트엔드 패키지 설치"
  (cd "$ROOT/frontend" && npm ci) || exit 1
fi

# 3) 종료 처리
BACK_PID=""
FRONT_PID=""
stop_process() {
  local pid="$1"
  [ -z "$pid" ] && return
  # Git Bash(Windows)에서는 Windows 프로세스 트리째 종료
  if [ -r "/proc/$pid/winpid" ] && command -v taskkill >/dev/null 2>&1; then
    taskkill //F //T //PID "$(cat "/proc/$pid/winpid")" >/dev/null 2>&1
  fi
  kill -- "-$pid" 2>/dev/null || kill "$pid" 2>/dev/null
}
cleanup() {
  trap '' INT TERM   # Ctrl+C 를 여러 번 눌러도 정리가 끊기지 않게 한다
  trap - EXIT
  echo "[start] 서버를 종료합니다..."
  stop_process "$FRONT_PID"
  stop_process "$BACK_PID"
  wait 2>/dev/null
}
trap cleanup INT TERM EXIT

# 4) 실행
echo "[start] 백엔드 → http://127.0.0.1:$BACK_PORT   프론트엔드 → http://localhost:$FRONT_PORT"
(cd "$ROOT/backend" && exec "$PY" -m uvicorn main:app --host 127.0.0.1 --port "$BACK_PORT" --reload) &
BACK_PID=$!
(cd "$ROOT/frontend" && exec npm run dev -- -p "$FRONT_PORT") &
FRONT_PID=$!

wait -n "$BACK_PID" "$FRONT_PID"
