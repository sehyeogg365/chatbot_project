# AGENTS.md — Codex 개발 규칙

온누리상품권 가맹점 안내 챗봇. React(Vite) + FastAPI + LangGraph ReAct Agent(Gemini).

- 현재 상태, 주요 함수, 이슈 → `HANDOVER.md`
- 추천 답변(`rag_search`) 개선 계획 → `REPLY_PLAN.md`
- 기능 설명, 실험 상세, 스크린샷 → `README.md` (일부 내용이 코드와 다름. `HANDOVER.md` §6 참고)
- 이 저장소에는 `CLAUDE.md`가 없다. 이 규칙은 코드, git log, `.claude/settings.local.json`의 실행 이력에서 도출했다.

## 1. 절대 규칙

1. **비밀값 금지**: API 키, 토큰, `.env`, `api_keys.txt` 내용을 코드, 문서, 로그, 커밋에 넣지 않는다. 변수 이름만 쓴다.
2. **env 파일 커밋 금지**: `.env*` 파일을 새로 커밋하지 않는다(`.env.example` 제외). 현재 `.gitignore`의 `*.env` 패턴은 `.env.vercel` 같은 이름을 막지 못한다.
3. **벡터DB를 함부로 재생성하지 않는다**: `python src/rag_setup.py`는 `vectordb/chroma_db`를 **삭제한 뒤** 다시 만들고, 유료/한도가 있는 임베딩 API를 호출한다. 사용자 승인 없이 실행하지 않는다.
4. **운영 설정은 승인 후에만 변경한다**: `backend/main.py`의 CORS `allow_origins`, `requirements.txt`, `frontend/.env.production`, Railway/Vercel 설정이 여기에 해당한다.
5. **Linux 배포 호환**: `requirements.txt`에 Windows 전용 패키지(`pywin32` 등)나 Streamlit을 넣지 않는다. 테스트, 평가용 패키지도 넣지 않는다(배포 이미지 최소화 목적).
6. **`master`에 push하면 자동 배포될 수 있다**(감시 브랜치는 미검증). push는 사용자가 요청할 때만 한다.

## 2. 환경과 실행

- Python 3.11, conda 환경 `new_env`. 모든 명령은 **프로젝트 루트**에서 실행한다.
- Windows 콘솔에서 한글이나 이모지 때문에 오류가 나면 `PYTHONIOENCODING=utf-8` 또는 `python -X utf8`을 쓴다.

```bash
uvicorn backend.main:app --reload            # 백엔드 :8000
cd frontend && npm run dev                   # 프론트 :5173 (/api 프록시 → :8000)
python src/rag_setup.py                      # 벡터DB 재생성: uvicorn 종료 후, 승인 후에만
pytest tests/ -v                             # 실제 Gemini 호출 (한도 소모)
```

- `python -m src.rag_setup`은 실패한다. `rag_setup.py`가 `import search_engine`을 패키지 경로 없이 하기 때문이다.
- 테스트, 평가용 추가 패키지(requirements에 없음): `pytest`, `ragas==0.4.3`, `tqdm`, `langchain-text-splitters`.

## 3. 코드 규칙

- **경로**: `Path(__file__).resolve()` 기준 절대경로를 쓴다. CWD에 의존하는 상대경로를 새로 만들지 않는다.
- **LLM/임베딩**: 반드시 `src/llm_config.py`의 `get_llm()`, `get_embeddings()`를 쓴다. 모델명을 다른 곳에 하드코딩하지 않는다.
  - 임베딩 모델을 바꾸면 벡터DB 전체를 재생성해야 한다(차원 3072, 불일치하면 검색 실패).
- **Gemini 응답**: `content`가 `list[dict]`로 올 수 있다. LLM 출력은 항상 `extract_text()`(`src/chatbot.py`)를 거친다. 이를 빠뜨려서 Query Rewrite가 조용히 실패하던 버그가 있었다.
- **Tool 추가/변경**: 다음을 한 묶음으로 수정한다.
  - `@tool` docstring
  - `SYSTEM_PROMPT`의 "도구 선택 기준"
  - `tools` 리스트
  - `tests/test_agent.py` 케이스
  - 라우팅은 코드가 아니라 LLM이 docstring과 프롬프트를 보고 결정한다.
- **카테고리 키워드**: `src/category_taxonomy.py`의 `CATEGORY_EXPANSIONS`에서만 관리한다. 문자열 매칭에는 `str.contains(..., regex=False)`를 쓴다(`음식(한식)` 같은 괄호 값 때문).
- **`src/chatbot.py`는 import 시점에 무거운 초기화를 한다**(CSV, Chroma, CrossEncoder, Agent). 모듈 최상단에 무거운 작업을 더 추가하지 않는다.
- **스타일**: 타입힌트(`list[str]`, `dict[str, str]`), 한글 docstring/주석, `# ─── 섹션 ───` 구분선을 쓴다. linter/formatter 설정은 없으니 주변 코드 스타일을 따른다.
- **프론트**: 함수형 컴포넌트와 CSS Modules(`*.module.css`)를 쓴다. 백엔드 주소는 `import.meta.env.VITE_API_URL`로 받는다.
- **레거시는 수정하지 않는다**: `___old/`, `mcp_server___old/`, `backend/routers/search___old.py`, `app*.py`, `multipage.py`.

## 4. 변경 후 검증 (필수)

| 변경 대상 | 실행 |
|---|---|
| `src/chatbot.py`, `src/category_taxonomy.py` | `pytest tests/test_agent.py -v` |
| `src/llm_config.py`, 벡터DB | `pytest tests/test_step1_gemini.py -v` |
| `backend/` | uvicorn 기동 후 `curl localhost:8000/health`, `POST /api/chat` 1회 |
| `frontend/` | `cd frontend && npm run build` |
| `rag_search` 검색/답변 로직 | `python experiments/ragas_comparison.py` (결과 CSV를 덮어쓰므로 먼저 백업) |

- 테스트는 실제 API를 호출하므로 Gemini 429가 날 수 있다. 429로 실패한 것은 코드 실패로 보고하지 말고 "한도로 미실행"이라고 구분해서 보고한다.

## 5. 응답 규칙

- 개발 중간 설명은 1~3줄로 제한한다.
- 최종 답변은 기본 15줄 이내로 쓴다.
- 이미 설명한 내용은 반복하지 않는다.
- 수정한 핵심 코드만 보여주고, 전체 코드는 출력하지 않는다.
- 작업 결과는 **구현 내용 → 수정 이유 → 검증 결과 → 미해결 사항 → 다음 작업** 순으로 정리한다.
- 상세 설명은 사용자가 요청할 때만 제공한다.
- 답변을 짧게 쓰더라도 코드 정확성, 안정성, 테스트 수준은 낮추지 않는다(§4 검증 생략 금지).
- 최종 요약만 남기지 말고 개발 중간 과정을 터미널 대화에 작업 순서대로 출력한다.
- **수정 전** 파일명, 함수명, 수정 목적을 알린다. 함수가 없으면 대상 섹션이나 컴포넌트를 명시한다.
- **수정 직후** 변경 전후의 실제 코드를 ```diff 블록으로 보여준다.
  - 삭제된 줄은 `-`, 추가된 줄은 `+`로 구분한다.
  - 주요 함수의 변경 내용과 주요 변경 hunk는 생략 없이 모두 표시한다.
- 실행한 명령과 판단 근거는 단계별로 1~3줄로 설명한다. Diff와 테스트 출력은 줄 수 제한에서 제외한다.
- **테스트 시작 시** 실행 명령을, 진행 중에는 주요 단계와 중간 결과를 출력한다.
- **테스트 종료 시** 통과·실패·미실행 내역과 실패 시 핵심 오류, 미실행 시 사유를 표시한다.

### 5.1. 기술적 의사결정과 협업

- 사용자의 개발 역량 향상을 위해 중요한 설계 판단은 사용자와 함께 내린다. 설명은 핵심 위주로 간결하게 작성한다.
- 중요한 기술적 의사결정에서는 현실적인 선택지 2~3개를 제시하고, 각 선택지의 장단점, 구현 난이도, 유지보수성을 비교한다.
- 추천하는 선택지와 그 이유를 설명한다. 단순히 “진행할까요?”라고 묻지 말고 구체적인 대안 중 어떤 방식을 원하는지 묻는다.
- 아키텍처, 기술 스택, DB 구조, 핵심 로직은 사용자가 방식을 선택한 후에만 변경한다.
- 위 설계 변경이나 별도 승인이 필요하지 않은 단순 버그 수정과 반복 작업은 자율적으로 진행한다.

## 6. 진행 기록 (`PROGRESS.md`)

- 주요 기능 개발이 끝날 때마다 `PROGRESS.md`를 갱신한다. 주요 기능이란 Tool 추가/변경, API 추가, 검색·답변 파이프라인 변경, 배포 구성 변경, 평가 실험 완료를 말한다.
- 항목 형식은 `PROGRESS.md` 상단 템플릿을 따른다. 최신 항목이 위에 오고, 날짜는 절대 날짜(YYYY-MM-DD)로 쓴다.
- 검증하지 않은 내용은 "미검증"으로 명시한다. 세부 내용은 HANDOVER.md나 README를 참조하는 링크로 대신한다.
- 기능 코드와 같은 커밋에 포함하거나, 바로 다음 `Chore:` 커밋으로 반영한다.

## 7. 변경 이력 보관 (`docs/changes/`)

파일을 수정하는 작업 1건마다 새 폴더를 만든다. 이력은 영구 보관한다.

```
docs/changes/YYYYMMDD-HHMM_<작업-slug>/
  CHANGE.md          # 구현 내용, 수정 이유, 검증 결과(명령+결과), 미해결 사항, 다음 작업, 변경 파일 목록
  changes.diff       # 실제 unified diff
  <작업-slug>.zip    # 배포용: 변경/추가된 파일만, 저장소 상대경로 유지
```

- **기존 이력은 덮어쓰지도, 수정하지도, 삭제하지도 않는다.** 같은 이름의 폴더가 이미 있으면 `_2`, `_3` 접미사를 붙인다. 잘못된 기록은 새 이력에서 정정한다.
- diff 생성 방법:
  - 추적 파일: `git diff -- <파일>`
  - 신규(untracked) 파일: `git diff --no-index /dev/null <파일>`
- ZIP과 `.diff`에는 비밀값(`.env*`, `api_keys.txt`)과 `vectordb/`, `node_modules/`를 포함하지 않는다.
- ⚠️ `backend/main.py`가 `docs/` 전체를 `/docs` 경로로 정적 서빙한다. 그래서 배포 서버에서 변경 이력과 ZIP이 공개될 수 있다. 민감한 내용은 이력에 적지 않는다.

## 8. 커밋

- 형식: `Feat:` / `Fix:` / `Chore:` + 한글 요약 (예: `Feat: 리랭커+쿼리 리라이트`). 기존 로그에는 소문자(`feat:`)도 섞여 있다.
- 실험 결과 CSV와 코드 변경은 커밋을 분리한다(기존 관례: `Feat:` 스크립트 / `Chore:` 결과).
