# PROGRESS.md — 개발 진행 기록

주요 기능 개발이 끝날 때마다 맨 위 "기록"에 항목을 추가한다(규칙: `AGENTS.md` §6). 최신 항목이 위에 온다.
현재 상태 전체는 `HANDOVER.md`, 추천 답변 계획은 `REPLY_PLAN.md`를 참고한다.

## 항목 템플릿

```markdown
### YYYY-MM-DD — <기능명> (`<커밋 해시>`)
- 구현 내용:
- 수정 이유:
- 검증 결과: <실행한 명령과 결과 / 미검증 사유>
- 미해결 사항:
- 다음 작업:
```

## 현재 진행 중 / 다음 작업

`HANDOVER.md` §7과 같은 순서다.
1. 커밋된 env 파일을 추적에서 제외 (사용자 승인 필요)
2. README와 코드 불일치 수정
3. RAGAS 평가 정비와 `context_precision` 0.0 원인 조사 (`REPLY_PLAN.md` §4-1)
4. LangGraph checkpointer 기반 메모리
5. 대화 이력 RDB 저장 → 인기 가맹점 집계 → 주간 리포트 (APScheduler)

## 기록

### 2026-12-15 — 인수인계 문서 작성
- 구현 내용: `AGENTS.md`, `HANDOVER.md`, `REPLY_PLAN.md`, `PROGRESS.md`를 작성했다. 코드, DB, 설정은 변경하지 않았다.
- 검증 결과: pytest 미실행(Gemini 한도 소모). 벡터DB는 읽기 전용 조회만 했다(5,000건, 3072차원).
- 미해결 사항: `HANDOVER.md` §6 참고.

### 이전 이력 (git log 요약, 상세는 각 커밋과 README 참고)

| 날짜 | 커밋 | 내용 |
|---|---|---|
| 2026-09-19~20 | `19b04c7`, `1176932`, `ed59388`, `8253c70` | Railway/Vercel 배포, 배포용 requirements 최소화, CORS |
| 2026-09-14 | `39aa58f` | Query Rewrite + Reranker 전/후 RAGAS 비교 |
| 2026-09-11 | `86fe1b9` | Query Rewrite + CrossEncoder Reranker |
| 2026-08-23 | `2540bba` | 카테고리 온톨로지(`category_taxonomy.py`)와 시각화 |
| 2026-07-27 | `86bb07e` | MCP 서버 비활성화 |
| 2026-07-22 | `254fcfa`, `307e3a7` | RAGAS 평가 도입, LLM을 `gemini-3.1-flash-lite`로 변경 |
| 2026-06-18 | `950d697` | Tool 4 `market_analysis`(입지 분석) |
| 2026-06-16 | `b8cb043` | 청크/k 튜닝 실험 |
| 2026-06-14 | `093719b`, `c0fef60` | pytest 도입, Gemini 임베딩 전환, LangSmith |
| 2026-06-03 | `ea1b7c8`, `b5881c6`, `df4e219`, `dc54489` | FastAPI 백엔드, React 전환, Tool-calling Agent, 보고서·인사이트 페이지 |
