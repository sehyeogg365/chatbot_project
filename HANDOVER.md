# HANDOVER.md — 인수인계 (2026-12-15 기준)

표기: **[확인]** = 코드, 파일, git으로 직접 확인함 · **[미검증]** = 저장소만으로 확인 불가하거나 추정 · **[계획]** = 아직 구현 안 됨
개발 규칙은 `AGENTS.md`, 추천 답변 개선은 `REPLY_PLAN.md`, 기능/실험 상세는 `README.md`를 참조한다.

## 1. 현재 구현 상태

| 영역 | 상태 | 근거 |
|---|---|---|
| 챗봇 API `POST /api/chat` | [확인] 구현됨 | `backend/routers/chat.py` → `src/chatbot.py:process_query` |
| PDF 보고서 `GET /api/report` | [확인] 구현됨 (NanumGothic 번들 폰트) | `backend/routers/report.py` |
| 헬스체크 `GET /health` | [확인] | `backend/main.py` |
| React 페이지 6종(Chat, Report, DataInsights, Architecture, Manual, QuestionGuide) | [확인] | `frontend/src/` |
| 배포 (Railway 백엔드 / Vercel 프론트) | [확인] URL이 README 8·10행에 있음 / [미검증] 현재 가동 여부 | README, `.vercel/project.json` |
| 로컬 벡터DB | [확인] 컬렉션 `langchain`, 차원 3072, 문서 5,000건 (sqlite 읽기 전용 조회) | `vectordb/chroma_db/chroma.sqlite3` |
| MCP 서버 | [확인] 미사용, 실행 불가(import 경로 `mcp_server.`가 폴더명 `mcp_server___old`와 다름) | `mcp_server___old/` |
| Streamlit 구버전 | [확인] 레거시로 남아 있음 | `app.py`, `___old/` |

## 2. 주요 파일과 함수

| 파일 | 함수/객체 | 역할 |
|---|---|---|
| `src/chatbot.py` | `pandas_filter` | 지역, 품목(온톨로지 확장), 디지털/지류 필터. `limit=20` |
| | `rag_search` → `rewrite_query` | Query Rewrite → `similarity_search(k=10)` → CrossEncoder → top3 |
| | `faq_answer` | `FAQ_DB` 9개 항목 키워드 매칭 (LLM 미사용) |
| | `market_analysis` | 시/도 단위 업종 포화도(≥1.3 치열, ≤0.7 낮음), 디지털 비율, 가맹점이 적은 지역 Top3 |
| | `SYSTEM_PROMPT`, `agent_app` | `create_react_agent`. 라우팅은 LLM이 결정 |
| | `process_query(query, history)` | 최근 3턴 history를 메시지로 변환해 agent 호출. 예외는 고정 문구로 반환 |
| | `extract_text` | Gemini의 `list[dict]` content 처리 |
| `src/llm_config.py` | `get_llm`, `get_embeddings` | `gemini-3.1-flash-lite` / `models/gemini-embedding-001` |
| `src/category_taxonomy.py` | `CATEGORY_EXPANSIONS`, `expand_category`, `ALL_CATEGORY_TERMS` | 대분류 → 취급품목 키워드 매핑 |
| `src/rag_setup.py` | (스크립트) | DB 삭제 → `document_list[:5000]` 청킹(500/100) → 임베딩 저장 |
| `src/search_engine.py` | `document_list`, 검색/통계 함수 | rag_setup용 문서 생성. 상대경로 사용 |
| `experiments/ragas_comparison.py` | `retrieve_mode_a/b`, `build_sample` | 추천 답변 전/후 비교 (`REPLY_PLAN.md` §3) |

- 대화 상태 [확인]: 서버는 무상태다. 프론트가 `history: [[user, bot], ...]`를 매번 보낸다. checkpointer는 없다.
- 환경변수 이름 [확인]:
  - `GOOGLE_API_KEY`(필수)
  - `LANGCHAIN_TRACING_V2`, `LANGCHAIN_ENDPOINT`, `LANGCHAIN_API_KEY`, `LANGCHAIN_PROJECT`
  - `VITE_API_URL`(프론트)
  - `OPENAI_API_KEY`는 `.env.example`에만 있고 코드에서 쓰지 않는다.
  - 로드 위치: `src/llm_config.py`는 `.env`, `src/chatbot.py`는 `api_keys.txt`를 로드한다.

## 3. 기술적 의사결정 (git log 근거)

| 결정 | 이유 | 커밋 |
|---|---|---|
| Streamlit → React + FastAPI | 리팩토링 (README "데이터 플로우" 전/후) | — |
| 규칙 분기 → LangGraph ReAct Tool-calling | 복합 조건 자동 분기 | `df4e219` |
| 임베딩 OpenAI → Gemini | 단일 공급자 (README 기술스택에는 아직 OpenAI로 표기) | `093719b` |
| LLM `gemini-2.5-flash` → `gemini-3.1-flash-lite` | RAGAS 평가 중 변경. 정확한 사유는 [미검증] | `307e3a7` |
| 그래프DB 대신 dict 온톨로지 | 기존 pandas 구조 유지. "음식점" 매칭 3,132 → 23,226건 (README "온톨로지") | `2540bba` |
| Query Rewrite + CrossEncoder | 어휘 불일치(recall), 벡터 순위 정밀도 문제 (README "RAG 고도화") | `86fe1b9` |
| requirements 최소화, langchain 버전 고정 해제 | 원본은 Windows freeze(UTF-16)라 `pywin32==311`, `streamlit`이 포함되어 Linux 빌드 실패. `langchain-core==1.2.4` 고정 시 `langchain-google-genai`와 충돌 | `19b04c7`, `17255c7`, `1176932` |
| PDF 폰트를 번들 NanumGothic으로 | 배포 환경에 Windows 폰트 없음 | `b00370a` |

## 4. 테스트와 평가 결과

- **pytest** [미검증]: 저장된 실행 결과가 없다. 이번 인수인계에서도 실행하지 않았다(실제 Gemini 호출, 한도 소모).
  - `tests/test_agent.py`: 라우팅 5케이스
  - `tests/test_step1_gemini.py`: 3케이스
- **청크 튜닝** [확인] `experiments/chunk_experiment.csv`:
  - k=5 평균 92%, k=10 평균 90%. chunk_size(500/1000/2000)는 결과에 영향 없음(문서가 짧음).
  - 상세는 README "RAG 파라미터 튜닝".
- **RAGAS 1차** [확인] `experiments/ragas_result.csv`: 질문 3개. context_recall은 모두 1.0이지만 reference가 Mode A 검색 결과에서 뽑은 상호명이라 편향되어 있다.
- **RAGAS 전/후 비교** [확인] `experiments/ragas_comparison.csv`: 수치는 `REPLY_PLAN.md` §3.
- **"RAG 단독 30% → 하이브리드 92%"** [미검증]: 저장소에서 30%의 근거를 찾지 못했다. 92%는 청크 튜닝 수치와 같다.

## 5. 배포

| 항목 | 상태 |
|---|---|
| Railway Start Command | [미검증] 저장소에 Procfile/railway.json 없음. 추정: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT` |
| Railway에서 chroma_db를 어떻게 확보하는지 | [미검증] `vectordb/`가 gitignore 대상. 비어 있으면 `rag_search`가 "찾을 수 없습니다"를 반환 |
| Vercel Root Directory | [미검증] `frontend` 예상 |
| `VITE_API_URL` | [확인] `frontend/.env.production`에 정의(빌드 타임 주입) |
| 자동 배포 | [확인] `.github/workflows` 없음. 플랫폼 Git 연동 방식. [미검증] 감시 브랜치(`master`/`main` 둘 다 원격에 있음) |
| CORS | [확인] `localhost:5173`, `chatbot-project-seven-ruddy.vercel.app`만 허용 |
| `/docs` | [확인·코드 해석] FastAPI Swagger(`/docs`)와 정적 마운트(`/docs/<파일>`)가 공존 |

## 6. 미해결 이슈

| # | 이슈 | 분류 |
|---|---|---|
| 1 | **`.env.vercel`, `.env.production.local`이 git에 추적되며 `VERCEL_OIDC_TOKEN` 값이 포함된 채 `origin/master`에 push됨**(`ed59388`, `4576ae1`). API 키 3종은 `[SENSITIVE]`로 마스킹됨. `api_keys.txt`, `.env`는 미추적 | [확인] 보안. 토큰 만료 여부 [미검증] |
| 2 | RAGAS `context_precision`이 모든 평가에서 0.0. 같은 샘플의 recall은 1.0인 경우도 있음 | [확인] 현상 / [미검증] 원인 |
| 3 | `experiments/ragas_eval.py`가 이제 존재하지 않는 `src.chatbot.retriever`를 import해서 실행 불가 | [확인] |
| 4 | Gemini 무료 티어 429. `process_query`가 예외를 삼켜 사용자에게는 "일시적인 오류"만 표시됨 | [확인] 처리 방식 / [미검증] 한도 수치 |
| 5 | Windows ChromaDB 파일 잠금: uvicorn 실행 중 `rag_setup.py`의 `rmtree`가 `PermissionError` | [확인] 코드 대응은 `chunk_tuning.py:_rmtree_safe`에만 있음 |
| 6 | 상대경로 잔존: `src/search_engine.py`, `src/rag_setup.py` (루트에서만 동작) | [확인] |
| 7 | `chat_endpoint`가 `async`인데 동기 `process_query`를 호출해 이벤트 루프 블로킹 | [확인] 코드 / [미검증] 실제 영향 |
| 8 | README와 코드 불일치. 모델명(2.5 Flash), 임베딩(OpenAI), `python -m src.rag_setup`, "DB 재사용", 맑은 고딕 폰트 | [확인] |
| 9 | requirements에 테스트/평가 패키지 없음. langchain 계열 버전 미고정으로 재현성 낮음 | [확인] |

## 7. 향후 작업 (우선순위순) [계획]

1. 이슈 1 조치: `git rm --cached .env.vercel .env.production.local`, `.gitignore`에 `.env*`와 `!.env.example` 추가, 토큰 무효화 확인. **사용자 승인 필요.**
2. README 불일치 수정(이슈 8). 배포 URL은 이미 반영됨(`58ce234`).
3. 추천 답변 품질 개선과 `context_precision` 조사 → `REPLY_PLAN.md`.
4. LangGraph checkpointer(`MemorySaver` 등)와 `thread_id` 기반 메모리. 현재의 "프론트 history 3턴" 방식을 대체.
5. 신규 기능: 대화 이력 RDB 저장 → 인기 가맹점 집계(`GROUP BY region, category`) → 주간 리포트 자동 발송.
   - APScheduler로 3시간 주기 집계.
   - `report.py`의 PDF 로직을 재사용.
   - 멀티 워커나 `--reload` 환경에서 잡이 중복 실행되지 않게 주의.
   - 현재 DB, 스케줄러, 메일 관련 코드는 없음.
