# 로그인과 주간 인기 가맹점 미리보기
- 인증 화면과 검색 순위 및 상세 그래프를 예시 데이터로 구현
- Supabase 연결 전 UI 검토 목적
- npm.cmd --prefix frontend run build 통과 (567 KB 번들 경고)
- node Playwright Edge 1440·390px에서 모의 소셜 버튼, 가입 전환, 수신 선택, 순위 10개와 상세 선택, 본문 가로 넘침 확인 통과. 첫 실행 인코딩 오류는 UTF-8로 해결
- git diff --check 및 ZIP 대조 통과
- 실제 인증·저장·메일·실데이터 미연동
- 다음 작업은 Supabase 연결
## 변경 파일
- frontend/src/App.jsx
- frontend/src/App.module.css
- frontend/src/components/Sidebar.jsx
- frontend/src/components/Sidebar.module.css
- frontend/src/pages/Preview.jsx
- frontend/src/pages/Preview.module.css