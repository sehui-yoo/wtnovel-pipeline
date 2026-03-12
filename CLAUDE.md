# 웹소설 자동 삽화 파이프라인 (wtnovel-pipeline)

## 프로젝트 개요

웹소설 텍스트를 입력받아 AI가 적절한 위치에 삽화를 자동으로 생성/삽입하는 풀스택 시스템.
사용자가 브라우저에서 소설 텍스트를 붙여넣으면, AI가 장면을 분석하고 삽화를 생성하여 소설 본문 사이에 삽입된 결과물을 보여준다.

---

## 기술 스택

| 구분        | 기술                                             | 용도                                |
| ----------- | ------------------------------------------------ | ----------------------------------- |
| 백엔드      | FastAPI (Python)                                 | API 서버, 파이프라인 오케스트레이션 |
| 프론트엔드  | Next.js (App Router) + TypeScript + Tailwind CSS | 브라우저 클라이언트                 |
| 텍스트 분석 | Anthropic Claude API (claude-sonnet-4-20250514)  | 장면 분석 + 이미지 프롬프트 생성    |
| 이미지 생성 | Leonardo AI API (Phoenix 1.0)                    | 삽화 이미지 생성                    |

## 프로젝트 구조

```
wtnovel-pipeline/
├── CLAUDE.md                    # 이 문서
├── .env.example                 # 환경변수 템플릿
├── .env.local                   # 실제 API 키 (gitignore)
├── .gitignore
│
├── backend/
│   ├── main.py                  # FastAPI 앱 + CORS 설정
│   ├── config.py                # 환경변수 로드 + 상수 정의
│   ├── requirements.txt         # Python 의존성
│   ├── api/
│   │   ├── __init__.py
│   │   ├── schemas.py           # Pydantic 요청/응답 모델
│   │   └── routes.py            # API 엔드포인트 (6개)
│   ├── pipeline/
│   │   ├── __init__.py
│   │   ├── reader.py            # 텍스트 → 문단 배열 파싱
│   │   ├── analyzer.py          # Claude로 장면 분석 + 삽화 위치 선정
│   │   ├── prompt_gen.py        # Claude로 이미지 프롬프트 생성
│   │   ├── image_gen.py         # Leonardo AI로 이미지 생성
│   │   ├── composer.py          # 텍스트 + 이미지 → 결과물 조합
│   │   └── orchestrator.py      # 파이프라인 실행 + SSE 이벤트 발행
│   ├── prompts/
│   │   ├── scene_analysis.txt   # 장면 분석 시스템 프롬프트
│   │   └── image_prompt.txt     # 이미지 프롬프트 생성 시스템 프롬프트
│   └── storage/                 # 생성된 이미지 저장 (job_id별 디렉토리)
│
└── frontend/
    ├── package.json
    ├── next.config.ts
    ├── tailwind.config.ts
    └── src/app/
        ├── layout.tsx           # 루트 레이아웃 (한국어, Geist 폰트)
        ├── page.tsx             # 메인 페이지 (3단계 UI 전환)
        ├── globals.css
        ├── components/
        │   ├── InputPanel.tsx       # 텍스트 입력 + 설정 (개수, 스타일)
        │   ├── ProgressTracker.tsx   # 실시간 진행상황 (SSE)
        │   ├── ResultViewer.tsx      # 삽화 포함 소설 뷰어
        │   └── IllustrationCard.tsx  # 개별 삽화 카드 (재생성 가능)
        ├── hooks/
        │   └── usePipeline.ts       # 파이프라인 상태관리 + SSE 연결
        ├── lib/
        │   └── api.ts               # 백엔드 API 클라이언트
        └── types/
            └── index.ts             # TypeScript 타입 정의
```

## 파이프라인 흐름

```
사용자 입력 (텍스트 + 설정)
  │
  ▼
[1] reader.py     - 텍스트를 빈 줄 기준으로 문단 배열 파싱
  │
  ▼
[2] analyzer.py   - Claude에게 전체 텍스트 전달 → 삽화 넣을 장면 N개 선정
  │                  (insert_after 인덱스, scene_summary, visual_elements, mood)
  ▼
[3] prompt_gen.py - 각 장면 + 주변 문맥(앞뒤 2문단) → Claude가 영어 이미지 프롬프트 생성
  │
  ▼
[4] image_gen.py  - Leonardo AI API로 이미지 생성 (POST → 폴링으로 완료 대기 → 다운로드)
  │
  ▼
[5] composer.py   - 원본 문단 배열에 삽화를 insert_after 위치에 끼워넣기
  │
  ▼
결과물 (JSON 또는 HTML 다운로드)
```

## API 엔드포인트

| Method | Path                              | 설명                                                  |
| ------ | --------------------------------- | ----------------------------------------------------- |
| POST   | `/api/jobs`                       | 파이프라인 작업 생성 (text, max_illustrations, style) |
| GET    | `/api/jobs/{id}/events`           | SSE 실시간 진행상황 스트림                            |
| GET    | `/api/jobs/{id}/result`           | 완성된 결과물 조회 (paragraphs 배열)                  |
| GET    | `/api/jobs/{id}/images/{idx}`     | 개별 이미지 파일 서빙                                 |
| POST   | `/api/jobs/{id}/regenerate/{idx}` | 특정 삽화 1장 재생성                                  |
| GET    | `/api/jobs/{id}/download`         | HTML 파일 다운로드                                    |

## 환경변수

```env
ANTHROPIC_API_KEY=sk-ant-...    # Claude API (텍스트 분석 + 프롬프트 생성)
LEONARDO_API_KEY=...             # Leonardo AI API (이미지 생성)
```

`.env.local` 또는 `.env` 파일에 설정. `.env.local`이 우선 적용됨.

## 실행 방법

```bash
# 백엔드 (터미널 1)

## 가상환경 실행
python3 -m venv .venv
source .venv/bin/activate

## 의존성 설치
cd backend
pip install -r requirements.txt

## 실행
cd backend && uvicorn main:app --reload --port 8000


# 프론트엔드 (터미널 2)
cd frontend && npm install && npm run dev
# → http://localhost:3000 접속
```

## 현재 config.py 설정값

- `CLAUDE_MODEL`: `claude-sonnet-4-20250514`
- `LEONARDO_MODEL_ID`: `de7d3faf-762f-48e0-b3b7-9d0ac3a3fcf3` (Leonardo Phoenix 1.0)
- `DEFAULT_ILLUSTRATIONS`: 3
- `DEFAULT_STYLE`: `anime style illustration`
- `MAX_ILLUSTRATIONS`: 5

---

## 진행 상황

### 완료된 작업

- [x] 프로젝트 구조 설계 및 초기 세팅
- [x] 백엔드 파이프라인 전체 구현 (reader → analyzer → prompt_gen → image_gen → composer → orchestrator)
- [x] 백엔드 API 엔드포인트 6개 구현 (jobs CRUD, SSE, 이미지 서빙, 재생성, HTML 다운로드)
- [x] 프론트엔드 전체 구현 (InputPanel, ProgressTracker, ResultViewer, IllustrationCard)
- [x] SSE 기반 실시간 진행상황 연동
- [x] Python venv 생성 및 의존성 설치 완료
- [x] 텍스트 분석: OpenAI → Anthropic Claude로 변경
- [x] 이미지 생성: DALL-E 3 → Leonardo AI로 변경
- [x] `.env.local` 지원 추가
- [x] 테스트용 샘플 소설 작성 (`backend/storage/sample.txt`)
- [x] Leonardo AI 400 에러 해결 (모델 ID를 Phoenix 1.0으로 수정)
- [x] E2E 동작 확인 완료 (텍스트 입력 → 장면 분석 → 이미지 생성 → 결과 출력)

### 미구현 (v2 이후)

- [ ] 캐릭터 일관성 유지 (캐릭터 시트 기반)
- [ ] 다회차(에피소드) 일괄 처리
- [ ] 스타일 커스터마이징 대시보드
- [ ] 사용자 피드백 루프 (삽화 수정/위치 조정)
- [ ] DB 도입 (현재 인메모리)
- [ ] 에러 핸들링 고도화 (재시도 로직, 사용자 친화적 에러 메시지)
- [ ] 배포 설정 (Docker, Vercel 등)

---

## 핵심 코드 설명

### orchestrator.py

- `jobs` dict: 인메모리 작업 저장소 (job_id → JobState)
- `job_events` dict: SSE 이벤트 큐 (job_id → asyncio.Queue)
- `run_pipeline()`: BackgroundTasks로 실행되며, 각 단계마다 `_emit()`으로 SSE 이벤트 발행
- 이미지 생성은 `asyncio.gather()`로 병렬 처리

### image_gen.py (Leonardo AI)

- POST로 생성 요청 → generationId 수신
- 2초 간격 폴링으로 완료 대기 (최대 120초)
- 완료 시 이미지 URL에서 다운로드 → 로컬 저장

### usePipeline.ts (프론트엔드)

- `phase`: "input" | "progress" | "result" 3단계 UI 전환
- `EventSource`로 SSE 구독, 이벤트마다 상태 업데이트
- 완료 시 자동으로 결과 조회 → result 화면 전환

## Leonardo AI 참고 모델 ID

| 모델         | ID                                     |
| ------------ | -------------------------------------- |
| Phoenix 1.0  | `de7d3faf-762f-48e0-b3b7-9d0ac3a3fcf3` |
| Phoenix 0.9  | `6b645e3a-d64f-4341-a6d8-7a3690fbf042` |
| Anime XL     | `e71a1c2f-4f80-4800-934f-2c68979d8cc8` |
| Flux Dev     | `b2614463-296c-462a-9586-aafdb8f00e36` |
| Flux Schnell | `1dd50843-d653-4516-a8e3-f0238ee453ff` |
| Lucid Origin | `7b592283-e8a7-4c5a-9ba6-d18c31f258b9` |
| SDXL 1.0     | `16e7060a-803e-4df3-97ee-edcfa5dc9cc8` |
