# Phase 5-A 본체 배포 기록

## 최종 운영 결과 · 2026-12-02 KST

소유자가 공식 도구의 hosting manifest 마지막 LF 1바이트를 허용했다. JSON 필드·값과 나머지 324개 파일, migration 0000~0020은 동일하다. 아래 보류 기록은 최초 패키징 당시 기록이다.

| 증거 | 결과 |
| --- | --- |
| 직전 기준선 | 13:56:17.645, v10 백업 SHA-256 `24d31fb74f4632079146c7276258a3633b25973c20ddddc3c843f320a9cd32b1`. validate·plan·격리 전체 복원 PASS. 16개 3,211행. 13:37 백업과 16개 데이터셋의 모든 행이 동일했다. 지갑 165개, 원장 522건. 실시간 조회에서 admission completed 1·failed 1, search completed 1. 이전에 완료 차감과 실패 건 전액 환불을 원장에 대조했다. |
| 운영 게시 | 기존 공개 Sites v98, 배포 ID `appgdep_6b0fa529d2288191bce51ee05be480e2`, 13:57:27.314 성공, 환경 revision 66, 게시 시도 1/1회. 저장한 버전의 Sites source SHA는 `803811bd7c63a65cd68f929afc3578d91f919a29`. 동결 GitHub #12와 전체 소스 tree 동일. 공식 저장 tar의 content hash `98b9e2847bdcd47f5b3bcbc6f9e0709b90033bb0eaba050961feb97bd240298e`, 파일 325개. |
| 실제 서비스 | 운영 도메인의 뉴스 목록과 검색(`스타파이터` 8개 이야기), 작품 목록, 퀴즈 질문, Guest Credit 잔액 표시와 로그인 진입점, 관리자 페이지와 수동 백업을 확인했다. AI 도우미 준비 중 안내와 Racing COMING SOON을 확인했다. 뉴스 홈에서 참조한 JS 29개·CSS 8개의 실제 HTTP 200과 동결 dist 원본 해시 37/37 일치. |
| 확인 범위 | 실제 회원 OAuth 인증 왕복, 퀴즈 응답 제출은 운영에서 실행하지 않았다. 사용자 쓰기 기능은 이전 격리 QA 증거를 재사용한다. 운영 관리자 화면의 Star Wars News Net·Forbes 수집 경고는 게시 전부터 관측했다. 신규 수집 작업 실행 0회. |
| 사후 데이터 | 14:01:41.484, v10 백업 SHA-256 `cbf587b7249551672007928a5242a808478a2a2183afab5f6f3c000f831cf7a4`. validate·plan·격리 전체 복원 PASS. 16개 3,292행. 기존 회원·인증·뉴스·작품·퀴즈·응답·설정·정책 데이터 보존. 기존 원장 522건의 모든 필드와 기존 지갑 165개 모두 보존. 신규 guest 11개, 원장 +34건(첫 방문 11·오픈 보상 11·출석 12, 각 +1). 기존 지갑 1개도 +1로 변했다. 신규·기존 176개 지갑 모두 원장 증감액·순번 대조 일치. 분석 세션 +25건. 보상과 관람의 주체는 집계에서 식별하지 않았다. |
| 호스팅 잔여 위험 | 운영 설치 Journal·DDL·후보 pending migration은 UNKNOWN이며 소유자가 위험을 수용했다. 사용자 데이터의 전후 비교와 플랫폼의 성공 이벤트가 실제 migration 실행 SQL의 근거를 제공하지는 않는다. v97 원복 미실행. |

## 2026-12-02 13:32 KST 사전 점검

| 항목 | 관측 결과 |
| --- | --- |
| 승인 범위 | 뉴스 중심 본체 PR #12의 기존 Sites 정상 게시 1회. 운영 설치 Journal, 전체 DDL, 대상별 pending migration은 UNKNOWN이며 소유자가 잔여 위험을 수용했다. |
| 현재 서비스와 원복 후보 | 운영 Sites 최신 저장 버전 97의 게시 상태 succeeded, 환경 revision 66. 저장 소스 `cc68ffbaaf93c0edc89e888093f1b90faee0acfa`, 보관 패키지 SHA-256 `b334b6770d3626da6a46ac0493145da5a7b025afbdc6b9ac95be65a358254c3b`. 원복용 버전 선택 가능. 실제 운영 원복 미실행. |
| 승인된 후보 | 원격 #12 HEAD와 CI 46790934411의 아티팩트 15561267905 내부 COMMIT이 모두 `98dd02a792f36c05902363660af5992bdbc438ad`. ZIP SHA-256 `0179ddd85c6bc7bdf7b7584e16b8943d5adea4fd9673165a3d0cb2f27ba38611`. |
| 배포 입력 | ZIP 내부 SHA256SUMS와 tar SHA-256 `f9ff1e29371bb1f7046f6d700d0d82192a6210c7d9ddbb97d099d40235863bb1` 일치. 동결 dist 파일 325/325의 경로와 바이트 일치. 운영 manifest와 migration 디렉터리를 후보·v97 양쪽 원본과 대조. SQL 21개 0000~0020, journal 파일 SHA-256 `85cd6868529e4da072e3edb5607b3e2ee89eb32632cb507e64d56b50bc03d2ed`, v10 백업 코드 동일. |
| 미결 상태 부분 조회 | 운영 DB에서 admission 2건(completed 1, failed 1), search 1건(completed 1). 두 조회 모두 마지막 페이지까지 상태를 확인했다. 전체 유료 거래·환불 의무와 Wallet/Ledger 검증은 직전 백업에서 수행한다. |
| 배포 직전 기준선 | 대기. 현재 보유 최신 파일은 10:41 KST 백업이다. 관리자 ‘수집 및 운영 → D1 백업 다운로드’가 16개 데이터셋의 건수와 행을 단일 D1 batch로 읽는다. Sites의 테이블별 페이지 조회에는 공통 스냅샷이 보장되지 않는다. |
| 게시 및 후속 작업 | 이번 승인으로 게시한 횟수 0/1. 사후 백업·hosted 기능 검사와 관리자 진단 개발은 대기 중이다. |

## 직전 백업 및 패키징 결과

| 검사 | 결과 |
| --- | --- |
| 운영 관리자 일관 백업 | 2026-12-02 13:37:06.281 KST, SHA-256 `8a10ec6092fdc17f9e30b8576ddc32c3a5fa02eba9ab635bb724edc616a52298`. v10/0020, 16개 데이터셋 3,211행, 지갑 165개, 원장 522건. |
| 복원 가능성 | 동결 후보의 validate와 plan 성공. 별도 빈 메모리 DB에서 3,211행 전체 대조, 최종 스키마·FK·무결성 통과. |
| 정상 이용 변화 | 10:41 백업의 원장 521건·회원·인증 연결 전체 보존. 신규 reward 1건(+1)이 변경된 지갑 1개와 일치한다. 분석 세션 2행 추가. |
| 미결 거래 | admission 완료 1건의 차감 −5, 실패 1건의 차감 −5·환불 +5, 완료 search 1건의 차감 −1을 새 원장에 연결했다. 조회 시점 started/refund_pending 0건. |
| Sites 소스 | 기존 운영 저장 버전 소스에서 동기화. Sites 원격 소스 커밋 `803811bd7c63a65cd68f929afc3578d91f919a29`와 GitHub 후보는 같은 Git tree `af53941a2bff2e13f1486040db326ccc063291d9`를 가리킨다. 자동 게시 없이 공식 도구로 패키징했다. |
| 게시용 파일 | 공식 포장 결과 SHA-256 `b30099abf85f3c4e22e485e3a3d8ad6362088960661e11793d89f4c139c04f45`. 배포 루트 기준 경로 325개 일치. 324개 파일 바이트 동일. 유일한 차이는 `.openai/hosting.json` 끝의 LF 1바이트(90 → 91바이트). JSON 필드·값과 migration 디렉터리 전체 동일. |
| 중단 | 후보 불일치 중단 조건 적용. 새 버전 저장 0회, 운영 게시 시도 0/1회, 사후 백업·hosted QA 미실행. 실행 중인 버전은 v97이며 원복할 배포 이벤트가 없다. |

공식 packager는 staging 중 hosting manifest에 LF를 붙여 JSON을 기록한다. 동결 manifest SHA-256은 `6e8ba02d707fca75c665ff80055f9704d04d063483f4844021d9f9502ba52aac`, 게시용 파일은 `c03a7dd2f33c7c3cc1da38e7ae8a3801f00563d4c70c53e37b84425ce280da21`이다. 소유자가 이 1바이트만 허용하거나 동결 바이트 그대로 저장할 수 있는 공식 경로를 확인하면 새 직전 기준선과 입력을 재확인한다. 게시 후에는 운영 이벤트·기능과 사후 백업을 대조하고, 앱 장애로 데이터가 정상일 때만 v97 코드 원복을 검토한다. 예기치 않은 migration과 데이터 손상은 자동 재시도 없이 중단한다.

원본 백업과 행 식별자는 비공개로 취급한다. 추가 Sites 리허설은 종료하고 Cloudflare 이전은 보류한다. 진단 기능은 본체 안정 확인 후 별도 Draft PR에서 진행한다.

[동결 후보](https://github.com/darkkyoung/Holocron/pull/12) · [동결 CI 아티팩트](https://github.com/darkkyoung/Holocron/actions/runs/46790934411/artifacts/15561267905) · [4-D 최종 감사](PHASE_4D_FINAL_ACCEPTANCE.md) · [4-D.1 대체 검증](PHASE_4D1_ALTERNATIVE_VERIFICATION.md) · [4-D.2 결과](PHASE_4D2_HOSTED_REHEARSAL.md)
