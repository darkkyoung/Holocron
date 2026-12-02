# Phase 5-A 본체 배포 기록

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

새 백업을 받으면 로컬에서 그 파일의 생성 시각·해시, v10 validate/plan, 기존 원장 불변성·지갑 잔액과 미결 의무를 확인한다. 기준선·게시 대상·동결 패키지의 일치가 확인된 후 1회 게시한다. 직후 이벤트·정적 자산·뉴스·작품·퀴즈·계정·Credit·관리자·AI OFF·Racing COMING SOON을 점검하고 새 사후 백업의 기존 행과 신규 거래를 대조한다. 예상 밖의 migration·데이터 손상·미설명 차이가 발견되면 중단하고 보고한다. 앱 오류에서 DB 정상 근거가 확보된 경우 저장 v97 코드 원복을 검토한다.

원본 백업과 행 식별자는 비공개로 취급한다. 추가 Sites 리허설은 종료하고 Cloudflare 이전은 보류한다. 진단 기능은 본체 안정 확인 후 별도 Draft PR에서 진행한다.

[동결 후보](https://github.com/darkkyoung/Holocron/pull/12) · [동결 CI 아티팩트](https://github.com/darkkyoung/Holocron/actions/runs/46790934411/artifacts/15561267905) · [4-D 최종 감사](PHASE_4D_FINAL_ACCEPTANCE.md) · [4-D.1 대체 검증](PHASE_4D1_ALTERNATIVE_VERIFICATION.md) · [4-D.2 결과](PHASE_4D2_HOSTED_REHEARSAL.md)
