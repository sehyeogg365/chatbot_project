# 협업 규칙 추가
- 변경 파일은 AGENTS.md이며 §5.1에 선택지 비교와 사용자 선택 기준을 추가했다.
- 중요한 설계 결정에 사용자가 참여하고 단순 작업은 자율적으로 처리하기 위해 변경했다.
- git apply --check --reverse docs/changes/20261215-2346_collaboration/changes.diff 통과. 미추적 파일의 수정 전후를 difflib으로 비교했다.
- python -X utf8 - 이전 ZIP과 비교해 §5.1 외 변경 없음과 새 ZIP의 원본 일치를 확인했다. 문서 변경으로 앱 테스트 생략.
- 미해결 사항 없음. 이후 기술 결정에 적용한다.
