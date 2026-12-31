# AGENTS.md — Codex 개발 규칙

온누리상품권 가맹점 안내 챗봇. React(Vite) + FastAPI + LangGraph ReAct Agent(Gemini).

## 문서 선택

관련 코드부터 확인한다. 공용 문서는 필요할 때만 목차 → 관련 절 → 부족하면 전문 순으로 읽는다. 현행 동작은 코드 우선(README 불일치는 HANDOVER.md §6). 기존 경로 유지, 중복 문서 생성 및 Claude 전용 설정·규칙 임의 변경 금지.

- 현황은 PROGRESS.md 현재 진행 중 / 다음 작업, 필요시 HANDOVER.md §1·7
- 버그는 HANDOVER.md §2·6, 신규 기능은 §1~3, 배포는 §5
- RAG는 REPLY_PLAN.md 해당 절(구현·기술·실험·계획)
- 상세 실험·UI·API·실행은 README.md 해당 절
- 고도화 전략·신규 기능 기획·개발 우선순위는 ROADMAP.md 해당 절
- 과거 변경은 대상 CHANGE.md, 필요시 changes.diff

## 1. 절대 규칙

- API 키·토큰·`.env`·api_keys.txt는 변수명만 사용. 코드·문서·로그·커밋에 값 금지. `.env*` 신규 커밋 금지(`.env.example` 제외).
- 벡터DB 재생성은 사용자 승인과 uvicorn 종료 후 `python src/rag_setup.py`로만 실행(vectordb/chroma_db 삭제, 유료 임베딩 한도 소모).
- backend/main.py CORS allow_origins, requirements.txt, frontend/.env.production, Railway/Vercel 설정 변경은 사전 승인 필수. requirements.txt에 Windows 전용·Streamlit·테스트·평가 패키지 금지.
- push는 사용자 요청 시만(master 자동 배포 가능).

## 2. 환경과 실행

루트에서 conda new_env(Python 3.11) 사용. Windows 인코딩 오류 시 `python -X utf8`.
- `uvicorn backend.main:app --reload`, `cd frontend && npm run dev`(:5173, /api → :8000)
- `pytest tests/ -v`(실제 Gemini 호출). 개발용 pytest, ragas==0.4.3, tqdm, langchain-text-splitters.

## 3. 코드 규칙

- `Path(__file__).resolve()` 기준 절대경로, 타입힌트, 한글 docstring·주석, `# ─── 섹션 ───`과 주변 스타일 준수.
- 모델명 하드코딩 없이 src/llm_config.py의 get_llm(), get_embeddings()만 사용. 임베딩 변경 시 DB 전체 재생성 필요(3072차원, §1).
- LLM 출력은 항상 src/chatbot.py의 extract_text() 처리(list[dict] 대응). 이 모듈 최상단에 무거운 초기화 추가 금지.
- Tool 추가·변경 시 LLM 라우팅용 @tool docstring, SYSTEM_PROMPT 도구 선택 기준, tools 리스트, tests/test_agent.py 케이스를 함께 수정.
- 키워드는 src/category_taxonomy.py의 CATEGORY_EXPANSIONS에서만 관리. 문자열은 `str.contains(..., regex=False)`.
- 함수형 컴포넌트, CSS Modules, import.meta.env.VITE_API_URL 사용.
- **레거시는 수정하지 않는다**: `___old/`, `mcp_server___old/`, `backend/routers/search___old.py`, `app*.py`, `multipage.py`.

## 4. 변경 후 검증 (필수)

| 변경 대상 | 실행 |
|---|---|
| `src/chatbot.py`, `src/category_taxonomy.py` | `pytest tests/test_agent.py -v` |
| `src/llm_config.py`, 벡터DB | `pytest tests/test_step1_gemini.py -v` |
| `backend/` | uvicorn 기동 후 `curl localhost:8000/health`, `POST /api/chat` 1회 |
| `frontend/` | `cd frontend && npm run build` |
| `rag_search` 검색/답변 로직 | `python experiments/ragas_comparison.py` (결과 CSV를 덮어쓰므로 먼저 백업) |

Gemini 429는 “한도로 미실행”으로 구분한다.

## 5. 응답 규칙

- 터미널에 작업 순서대로 명령과 근거를 단계별 1~3줄로 설명(diff·테스트 출력 제외). 수정 전 파일·함수(또는 섹션·컴포넌트)와 목적을 알린다.
- 수정 직후 실제 변경 전후를 diff 코드 블록(-/+ 표기)으로 제시한다. 전체 파일 대신 주요 함수와 주요 변경 hunk를 빠짐없이 표시한다.
- 테스트 시작 시 명령, 진행 중 단계·중간 결과, 종료 시 통과·실패·미실행과 핵심 오류·사유를 보고한다.
- 최종은 기본 15줄 이내로 구현 내용 → 수정 이유 → 검증 결과 → 미해결 사항 → 다음 작업 순서. 반복 없이 상세 설명은 요청 시만. 정확성·안정성·§4 검증 유지.

### 5.1. 기술적 의사결정과 협업

중요한 결정은 대안 2~3개의 장단점·난이도·유지보수성과 추천 근거를 간단히 제시하고 선택을 묻는다. 아키텍처·기술 스택·DB 구조·핵심 로직은 사용자 선택 후 변경한다. 승인 불필요한 단순 버그·반복 작업은 자율 진행한다.

## 6. 진행 기록

Tool 추가·변경, API 추가, 검색·답변 파이프라인이나 배포 구성 변경, 평가 실험 완료 시 PROGRESS.md 상단 템플릿에 따라 최신순 기록(YYYY-MM-DD, 미검증 명시, 상세는 HANDOVER.md나 README.md 링크). 기능과 같은 커밋 또는 직후 Chore: 커밋에 포함한다.

## 7. 변경 이력 보관

파일 수정 작업마다 `docs/changes/YYYYMMDD-HHMM_<작업-slug>/` 생성(중복 시 _2, _3). 기존 이력 영구 보존, 덮어쓰기·수정·삭제 금지. 정정은 새 이력에 쓴다.

- CHANGE.md에 §5 결과 순서로 검증 명령·결과와 변경 파일 목록까지 기록.
- changes.diff는 추적 파일 `git diff -- <파일>`, 신규 파일 `git diff --no-index /dev/null <파일>`의 unified diff.
- `<작업-slug>.zip`은 변경·추가 파일만 저장소 상대경로로 압축.
- /docs 공개 가능. 이력에 민감정보 금지. ZIP·diff에서 `.env*`, api_keys.txt, vectordb/, node_modules/ 제외.

## 8. 커밋

`Feat:` / `Fix:` / `Chore:` + 한글 요약. 실험 스크립트(Feat:)와 결과 CSV(Chore:)는 별도 커밋.
