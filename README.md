# persona

kwonsee 게스트 기능 `persona`(사주)를 팀이 따로 개발하기 위한 단독 프로젝트입니다. 개발이 끝나면 kwonsee 로 다시 병합합니다.

## 실행

1. `backend/.env.example` 을 `backend/.env` 로 복사하고 값을 채웁니다.
2. 실행: Windows 는 `.\start`, 그 외는 `bash start.sh` (처음에는 패키지를 설치합니다)
   - 프론트엔드: http://localhost:5173 (CORS 때문에 `127.0.0.1` 이 아닌 `localhost` 로 접속)
   - 백엔드: http://127.0.0.1:8080
3. kwonsee 와 포트가 같으므로 동시에 켤 수 없습니다.

`backend/data/` 의 만세력 CSV 는 저장소에 올리지 않습니다. 파일을 전달받거나 `backend` 폴더에서
`python interactors/data_download_service.py` 로 내려받습니다 (`KASI_API_KEY` 필요).

## 폴더 대응

| persona | kwonsee | 병합 |
| --- | --- | --- |
| `backend/` | `backend/spokes/guest/persona/` | O |
| `frontend/app/saju/` | `frontend/app/saju/` | O |
| `frontend/components/saju/` (새 컴포넌트는 여기에) | `frontend/components/saju/` | O |
| `frontend/` 의 나머지, 루트 파일 | 단독 실행용 틀 | X |

백엔드 폴더는 그 자체가 실행 루트입니다. `from interactors.saju_service import ...` 처럼 `backend/` 기준으로 import 합니다.
`package.json` 에 패키지를 추가하거나 `components/ui`, `lib` 를 고쳤다면 kwonsee 에도 따로 반영해야 합니다.

## 브랜치

`main` 에서 기능별 브랜치(`feat-...`)를 만들고, 완료되면 `main` 으로 병합합니다.

## kwonsee 로 병합

`guest-base` 태그는 마지막으로 kwonsee 와 같았던 시점입니다. 그 뒤의 변경만 옮깁니다.
kwonsee 폴더에서 새 브랜치를 만든 뒤 Git Bash 로 실행합니다.

```bash
P=../persona
git fetch "$P" main
BASE=$(git -C "$P" rev-parse 'guest-base^{commit}')
git diff --binary --relative=backend "$BASE" FETCH_HEAD | git apply -3 --directory=backend/spokes/guest/persona
git diff --binary "$BASE" FETCH_HEAD -- frontend/app/saju frontend/components/saju | git apply -3
```

변경이 없는 쪽은 `No valid patches in input` 이 나오며 무시해도 됩니다. 확인 후 커밋하고, persona 에서 `git tag -f guest-base main` 으로 태그를 옮깁니다.
