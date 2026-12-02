# Phase 6-A · 런타임 오류 기록 운영 게시

## 배포 입력과 결과

운영 도메인 holocron.kr에는 PR #19의 오류 조회 기능을 게시했다. Racing 후보는 이 운영 소스에서 분기했다.

| 항목 | 2026-12-02 증거 |
| --- | --- |
| 승인된 입력 | [PR #19](https://github.com/darkkyoung/Holocron/pull/19) `079b362ea93fd3f47cbad7d2d6dacfc8f4602201`. [실제 CI 46818792954](https://github.com/darkkyoung/Holocron/actions/runs/46818792954) 성공. [아티팩트 15573868983](https://github.com/darkkyoung/Holocron/actions/runs/46818792954/artifacts/15573868983)의 COMMIT과 내부 SHA256SUMS 검증 성공. ZIP SHA-256 `c1b19bed3c8c0a5555b25be48db107dbe856ed40558c413e9a7369d510cd952e`. |
| 패키지 | CI tar SHA-256 `eb8891ba0c34ec608691794d1a8f520ba140287ef05c16edf316bbc4e50ebc5f`. 운영 입력 340개 경로 중 339개 파일이 바이트 단위로 같았다. manifest 파일은 마지막 LF 1바이트만 추가됐다. 0000~0020과 journal, v10 백업 코드는 v99와 동일했다. |
| Sites | v99 → v100, 환경 revision 66. 14:57:32 KST에 승인된 1회를 게시했고 성공했다. 게시 이벤트 `appgdep_6b0fb33e99288191aa1fcd24bd73e821`, Sites 소스 `31b0f4a341688ea1365d67fcbeaacbf9610e8392`. #19와 같은 Git tree `1c4f3abb54bb011798764b1cede9f0de58bb8f54`. 저장된 tar SHA-256 `b8060b2abd69170570bb85cab174abed8a2c5727e454622d7e5f94cf207c6ca1`. |
| 14:56:37 KST 직전 백업 | 16개 데이터셋 3,368행, 지갑 187개, 원장 589건. SHA-256 `4f1ac6f2ca5fd8d557850324b49fb5fa17b9ada7ca99ee18eaa3546a349c23fe`. validate/plan 성공. v99 사후 백업과 모든 행이 같았다. |
| 14:59:00 KST 사후 백업 | 16개 데이터셋 3,441행, 지갑 198개, 원장 622건. SHA-256 `85c55b2229ae7796308906fd8bfdc7b4cb1dfc25122f271977179dfac770da05`. validate/plan 성공. 기존 지갑·원장 전 필드와 기존 회원·뉴스·작품·퀴즈·설정이 보존됐다. 첫 방문·오픈·출석 각 11건의 +1 보상과 잔액 +33이 일치했다. 분석 세션 18개 추가, 기존 4개의 누적값 갱신. 기존 세션 키와 최초 방문 시각이 보존됐다. |

## 실제 서비스에서 확인한 범위

- 로그인한 관리자가 수동 진단을 실행했다. 보고서와 내보낸 JSON의 빌드 SHA가 #19와 일치했다. 11개 항목 중 정상 9개, 수집 주의 1개, 호스팅 UNKNOWN 1개였다. Star Wars News Net과 Forbes 경고는 게시 전부터 있던 후속 개선 사항이다.
- 오류 조회 페이지에서 1시간·24시간 필터를 실행했다. 이 요청을 처리한 인스턴스의 표시와 내려받은 JSON 모두 24시간 조건에서 오류 그룹 0개였다. 인스턴스 재시작 시 기록이 사라지며 다른 인스턴스 상태는 소유자용 로그를 조회한다. 진단과 오류 로그의 복사 버튼은 각각 성공을 표시했다. 브라우저 연결을 통한 클립보드 재읽기는 빈 문자열이어서 운영 클립보드 바이트 일치는 미확인이다. JSON 파일은 두 건 모두 직접 파싱했다.
- 관리자 쿠키가 없는 운영 호스트에서 오류 API가 UNAUTHORIZED를 반환했다. 실제 화면에서 뉴스 검색 '스타파이터' 8건, 작품 49개, 퀴즈 질문을 확인했다. 실서비스에 장애를 주입하지 않았다.
- v100의 관리자 홈에 같은 오류 조회 링크가 두 번 표시됐다. 동작하는 목적지는 하나이며 Alpha 개발 후보에서 중복을 정리했다. 운영 Journal·전체 DDL·pending migration은 기존 위험 수용 범위인 UNKNOWN으로 유지한다.

[이전 v99 기록](PHASE_5B_RUNTIME_LOGGING.md) · [Racing 격리 QA](PHASE_6A_RACING_QA.md) · [운영 Alpha 승인 조건](PHASE_6A_RACING_OPERATIONS.md)
