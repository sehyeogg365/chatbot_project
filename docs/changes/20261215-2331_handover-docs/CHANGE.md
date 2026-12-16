# 2026-12-15 23:31 — 인수인계 문서 작성

- **구현 내용**: 루트에 `AGENTS.md`(개발, 응답, 이력 규칙), `HANDOVER.md`, `REPLY_PLAN.md`, `PROGRESS.md`를 새로 추가했다.
- **수정 이유**: Codex로 인수인계하기 위해서다. 응답 규칙과 변경 이력 보관 규칙은 사용자 요청에 따라 추가했다.
- **검증 결과**:
  - `git status --short`로 위 4개 파일과 이 폴더만 추가된 것을 확인했다. 기존 notebooks 수정은 작업 이전부터 있던 것이다.
  - 문서에 비밀값 패턴(`AIza`, `sk-`, `eyJ`, 이메일)이 없는 것을 grep으로 확인했다.
  - pytest는 실행하지 않았다. 문서만 변경했고, 실제 Gemini 호출로 한도를 소모하기 때문이다.
- **미해결 사항**: `HANDOVER.md` §6 참고. 특히 커밋된 env 파일 문제가 있다.
  - 이 이력 폴더도 `backend/main.py`의 `/docs` 정적 서빙으로 배포 서버에서 공개될 수 있다.
- **다음 작업**: `PROGRESS.md`의 "현재 진행 중 / 다음 작업" 참고.
- **변경 파일**: `AGENTS.md`(신규), `HANDOVER.md`(신규), `REPLY_PLAN.md`(신규), `PROGRESS.md`(신규)
- **첨부**: `changes.diff`, `handover-docs.zip`
