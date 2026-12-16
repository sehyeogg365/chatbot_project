# 터미널 개발 과정 표시
- 구현 내용 및 변경 파일은 AGENTS.md §5의 수정 전 안내, 즉시 Diff 표시, 테스트 단계별 보고 규칙이다.
- 수정 이유는 작업 중 변경 내용과 검증 과정을 확인할 수 있도록 하기 위해서다.
- git apply --check --reverse --unidiff-zero docs/changes/20261215-2340_terminal-progress/changes.diff 통과. 미추적 문서의 편집 전후를 difflib으로 비교했다.
- python -X utf8 - 규칙 및 ZIP 원본 일치 검사 통과. 문서 변경으로 앱 테스트 생략.
- 미해결 사항 없음. 다음 작업부터 적용한다.
