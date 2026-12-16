# REPLY_PLAN.md — 추천 답변 생성 개선 계획

표기: **[확인]** = 코드, 데이터, 실험 CSV로 확인함 · **[미검증]** = 가설 또는 추정 · **[계획]** = 아직 구현 안 됨
범위: "분위기 좋은 한식집 추천해줘"처럼 **추천형 질문**에 답하는 경로(`rag_search` + Agent 최종 답변).
조건 검색(`pandas_filter`)은 범위 밖이다. 배경 설명은 README "RAG 고도화" 절을 참조하고, 여기서는 반복하지 않는다.

## 1. 현재 구현 [확인]

```
사용자 질문 → Agent(SYSTEM_PROMPT)가 rag_search 선택
  → rewrite_query(): LLM이 검색 쿼리로 재작성 (실패 시 원본)
  → vectorstore.similarity_search(k=10)            # vectordb/chroma_db, gemini-embedding-001 (3072차원)
  → CrossEncoder("cross-encoder/ms-marco-MiniLM-L-6-v2") 점수 → top3
  → "유사도 검색 결과 (3개): [1] 상호명: … | 위치: … | 주요품목: … | 디지털상품권: …"
  → Agent가 SYSTEM_PROMPT "답변 원칙"에 따라 최종 답변 생성 (gemini-3.1-flash-lite, temperature 0.3)
```
코드: `src/chatbot.py`의 `QUERY_REWRITE_PROMPT`, `rewrite_query`, `rag_search`, `SYSTEM_PROMPT`.

### 데이터 사실 (2026-12-15, `chroma.sqlite3` 읽기 전용 조회) [확인]

- 벡터DB 문서 수는 **5,000건**이다. 전체 가맹점은 150,501건이므로 **약 3.3%만 인덱싱**되어 있다. 원인은 `rag_setup.py`의 `se.document_list[:5000]`이다.
- 지역 분포가 크게 치우쳐 있다:
  - 광주 1,600 / 경기 889 / 서울 595
  - 부산 119 / 울산 26 / 제주 12
  - 그래서 추천 결과의 지역 다양성과 정확도가 데이터 단계에서 이미 제한된다.
- 문서 평균 길이는 **약 47자**다(`chroma:document` 기준). README의 "~120자"나 `chunk_tuning.py` 주석의 "~100자"와 다르다. 어느 쪽이든 chunk_size(500 이상)보다 짧아서, "청킹이 일어나지 않는다"는 결론은 유지된다.
- 메타데이터 키는 `id`, `name`, `location`(시/도)뿐이다. 업종, 디지털 여부는 메타데이터에 없고 본문 텍스트에만 있다.
- `rag_search`는 메타데이터 필터를 쓰지 않는다. 질문의 지역 조건은 Query Rewrite와 임베딩 유사도에만 의존한다.

### 구현상 한계

| 한계 | 분류 |
|---|---|
| 지역, 디지털 조건을 벡터 검색에서 강제하지 못함 | [확인] 코드 |
| CrossEncoder가 영어 MS MARCO로 학습된 모델이라 한국어 관련성 판단이 약할 수 있음 | [미검증] |
| "분위기", "혼밥" 같은 속성은 데이터(상호명, 지역, 품목)에 없음. 그래서 검색 품질과 무관하게 근거 있는 답변이 원천적으로 어려움 | [확인] 데이터 / [미검증] 영향 크기 |
| RAGAS 평가는 별도 `ANSWER_PROMPT`(2~3문장)로 답변을 만든다. **실제 Agent 최종 답변은 평가 대상이 아님** | [확인] `experiments/ragas_comparison.py` |

## 2. 도입된 기술과 도입 사유 [확인]

| 기술 | 해결하려던 문제 | 커밋 |
|---|---|---|
| Query Rewrite | 구어체 질문과 정형 문서 간 어휘 불일치(recall) | `86fe1b9` |
| CrossEncoder Reranker (k=10 → top3) | bi-encoder 순위의 정밀도 | `86fe1b9` |
| 온톨로지(`category_taxonomy.py`) | 업종 표기 불일치. `pandas_filter`에만 적용되고 `rag_search`에는 미적용 | `2540bba` |
| 청크 튜닝 (k=5 채택) | 실험 결과 k가 실질 변수. 단, 현재 코드는 rerank 구조로 바뀌어 k=10 후보를 씀 | README "RAG 파라미터 튜닝" |

## 3. 비교 실험 결과 [확인]

`experiments/ragas_comparison.csv` (질문 3개, 채점 LLM은 `gemini-3.1-flash-lite`, `AnswerRelevancy(strictness=1)`)
- A = MMR k=5, rewrite/rerank 없음 (`b659338` 시점)
- B = 현재 경로

| 지표 | A_before | B_after | Δ |
|---|:---:|:---:|:---:|
| faithfulness | 0.2000 | 0.3333 | +0.133 |
| answer_relevancy | 0.7859 | 0.8099 | +0.024 |
| context_precision | 0.0000 | 0.0000 | 0 |
| context_recall | 0.3333 | 0.1667 | −0.167 |

질문별 faithfulness (A → B):
- 한식집: 0.6 → 0.0
- 서울 디지털 카페: 0.0 → 1.0 (B에서 "스터디카페 공유"가 제외됨)
- 혼밥: 0.0 → 0.0

해석:
- 샘플이 3개뿐이라 **결론을 내릴 수 없는 수준**이다 [확인].
- `context_precision`이 전부 0.0인 원인은 미확정이다 [미검증]. 가설은 다음과 같다.
  - (a) 채점 LLM 응답 파싱 실패. Gemini의 `list[dict]` content 문제가 RAGAS 내부에서도 발생했을 수 있다.
  - (b) reference가 "조건 서술형"이라 개별 context와 매칭되지 않는다. 단, 상호명형 reference를 쓴 `ragas_result.csv`도 0.0이라 (b)만으로는 설명되지 않는다.
  - (c) RAGAS 0.4.3 legacy 지표와 `LangchainLLMWrapper` 조합 문제.

## 4. 향후 개발 순서 [계획]

각 단계는 **측정 → 변경 → 같은 평가셋으로 재측정**한다. 단계마다 변경 변수는 하나만 둔다.

1. **평가 기반 정비** (코드 동작 변경 없음)
   - `context_precision` 0.0 원인 조사:
     - RAGAS 디버그 로그로 채점 프롬프트와 응답 원문을 확인한다.
     - `LLMContextPrecisionWithReference` 등 현행 클래스로 교체해 본다.
     - 수동 라벨 3건과 대조한다.
   - 평가 질문을 3개에서 20개 이상으로 늘린다. 지역 명시, 지역 미명시, 디지털 조건, 속성형("분위기")을 섞는다.
   - 평가 경로에 **실제 Agent 최종 답변 모드**(`process_query`)를 추가한다.
   - 깨진 `experiments/ragas_eval.py`는 정리하거나 삭제한다.
2. **인덱스 커버리지 확대**
   - 5,000건 제한을 해제하거나 지역 층화 샘플링을 한다.
   - 메타데이터에 `category`(온톨로지 대분류), `digital`을 추가한다.
   - 비용이 들고 DB를 재생성해야 하므로 **사용자 승인 필요**하다. 기존 DB는 백업한다.
3. **하이브리드 검색**
   - 질문에서 지역을 추출(`extract_area_category` 재사용)하고 Chroma `filter={"location": ...}`를 적용한다.
   - 비교 대상: 필터 없음 / 필터 있음.
4. **한국어 Reranker 비교**
   - 후보 [미검증]: `BAAI/bge-reranker-v2-m3`, `Dongjin-kr/ko-reranker`.
   - 지금의 ms-marco 모델과 같은 평가셋으로 비교한다. 지연시간과 Railway 메모리도 함께 측정한다.
5. **답변 생성 프롬프트**
   - 데이터에 없는 속성(분위기 등)은 "데이터로 확인 불가"라고 명시하게 한다.
   - 근거가 된 가맹점만 언급하게 한다(faithfulness 개선 목적).
6. **후보 수, top-n 튜닝**: k(10/20) × top-n(3/5) 조합을 비교한다.

산출물 규칙:
- 각 실험의 결과는 `experiments/<실험명>.csv`에 저장한다.
- 요약은 README 실험 절에 추가한다. 이 문서에는 결론과 다음 단계만 갱신한다.
