# HOLOCRON Development Chronicle

## 2026-12-04 · Phase 6-H.4 통합 운영 게시

PR #28~30의 HUD·단계별 연출·플레이어를 11:37 KST에 한 번 게시했다. 원본의 81개 블록과 패키지 357개 파일을 확인했다. [운영 근거·관람 절차](operations/PHASE_6H4_RELEASE.md) · [후보 PR #30](https://github.com/darkkyoung/Holocron/pull/30) · [후보 CI](https://github.com/darkkyoung/Holocron/actions/runs/47249068668)

## 2026-12-04 · Phase 6-H.3 관람 경험

PR #29의 연출 위에 관람 컨트롤, HUD 설정 저장, 종료 후 장면 이동을 구현했다. 7경기 합성 pack과 비교 화면을 기록했다. [관람 절차·비교 화면·검증](operations/PHASE_6H3_PLAYER.md) · [Draft PR #30](https://github.com/darkkyoung/Holocron/pull/30) · [구현 75ae025](https://github.com/darkkyoung/Holocron/commit/75ae025e6769e1a9d37f15a7e5af88ff0092f2fe) · [최종 HEAD 검사](https://github.com/darkkyoung/Holocron/pull/30/checks)

## 2026-12-03 · Phase 6-H.2 단계별 방송 연출

PR #28 HUD에 단계별 방송 표현을 추가했다. 합성 구형 레시피 재빌드가 PR #28과 바이트 단위로 일치했고, 예선·HYPER·DSQ의 공개 경계를 검증했다. [기능·화면·검증](operations/PHASE_6H2_PRESENTATION.md) · [Draft PR #29](https://github.com/darkkyoung/Holocron/pull/29) · [구현 405c73f](https://github.com/darkkyoung/Holocron/commit/405c73fd2eb65d319829acfad6179c366e0fd09f) · [최종 HEAD 검사](https://github.com/darkkyoung/Holocron/pull/29/checks)

## 2026-12-03 · Phase 6-H.1 방송 HUD 복원 후보

로컬 v0.14의 영상 위 순위표와 플레이어를 PR #26의 공개 구간 재생기에 복원했다. 예선은 공개된 누적 최고 기록을 기준으로 표시한다. 모든 비교에는 합성 경기를 사용한다. [기능별 대조와 검증](operations/PHASE_6H1_HUD.md) · [기존 아키텍처 결정](architecture/adr/0001-client-side-racing-premiere.md)

구현 커밋 [13b2186](https://github.com/darkkyoung/Holocron/commit/13b2186a9d1e47fc6988c3bfa91a5fe17b79a1e7) · [Draft PR #28](https://github.com/darkkyoung/Holocron/pull/28) · [최종 HEAD와 검사 상태](https://github.com/darkkyoung/Holocron/pull/28/checks). 격리 Chromium에서 관리자 전체 방송·Replay와 일반 사용자 차단을 검증했다. 소유자 PC·모바일에서 HUD 가독성과 예선 프레임 간격을 확인하는 것이 다음 검토 항목이다.

## 2026-12-03 · Phase 6-G.2 관리자 Premiere v104

13:09 KST Sites v104에 PR #26을 한 번 게시했다. 원본 pack과 migration 0000~0020을 유지했다. 예선 끊김의 관측·세 버전의 설계 비교·정량 결과를 사례 연구로 정리했다. 이후 주요 설계 결정은 ADR과 사례 연구에 남긴다. [v104 운영 기록](operations/PHASE_6G2_PREMIERE_RELEASE.md) · [ADR 0001](architecture/adr/0001-client-side-racing-premiere.md) · [포트폴리오 사례 연구](case-studies/racing-premiere.md)

## 2026-12-03 · Phase 6-G.1 브라우저 Premiere 후보

기존 v103과 PR #25가 응답마다 한 장면을 받던 경로를 동일한 합성 경기로 비교했다. 새 수동 Premiere는 6초의 공개 구간, 브라우저 재생 시계, FINAL 이후 30초 단위 로컬 Replay를 사용한다. 서버 공개 경계·단계별 시험 재생·재접속·관리자 인증과 실제 패키지의 Chromium 화면을 격리 검증했다. 이번 작업의 운영 게시 횟수는 0회다. [설계·관람 방법·검증 기록](operations/PHASE_6G1_CLIENT_PREMIERE.md) · [Draft PR #26 및 후보 SHA](https://github.com/darkkyoung/Holocron/pull/26/commits) · [후보 CI](https://github.com/darkkyoung/Holocron/pull/26/checks)

## 2026-12-02 · Phase 6-G 운영 v103 및 성능 후보

23:13:27 KST v103 게시 1회. 기존 3,659행 전체 보존 및 신규 보상을 대조했다. 별도 후보는 800ms를 넘는 요청 간격에서 위치 보간이 끊기는 결함과 예선 자동 추적 대상을 수정했다. [배포·측정·실기기 확인법](operations/PHASE_6G_PERFORMANCE.md) · [원인 분석](operations/PHASE_6G_RENDER_PATHS.md) · [성능 Draft PR #25](https://github.com/darkkyoung/Holocron/pull/25) · [최종 HEAD 검사](https://github.com/darkkyoung/Holocron/pull/25/checks) · [운영 후보 CI](https://github.com/darkkyoung/Holocron/actions/runs/46855260825)

## 2026-12-02 · Phase 6-F 운영 v102

18:37:06 KST v102 게시. 관리자 시험 재생에서 8인 WebGL, 카메라와 포디엄, 본경기 재접속(2:35 → 2:38)을 관측했다. 사전 3,558행 전부 보존, 사후 3,645행과 별도 편성 JSON revision 0을 확인했다. 시상식 종료 후 작동 의미가 없는 실시간 복귀 버튼을 재현해 별도 후보에 수정·회귀 검사를 추가했다. [운영 게시·측정 및 관리자 관람 절차](operations/PHASE_6F_RACING_BROADCAST_QA.md) · [운영 후보 CI](https://github.com/darkkyoung/Holocron/actions/runs/46850785322) · [수정 후보 Draft PR #24](https://github.com/darkkyoung/Holocron/pull/24) · [후보 HEAD 검사](https://github.com/darkkyoung/Holocron/pull/24/checks)

## 2026-12-02 · 관리자 Racing 편성 및 운영 v101

12/02 v101 게시 1회와 기존 백업 3,464행의 전체 필드 보존을 확인했다. Phase 6-E에서 기존 관리자 화면에 예약·연기·취소와 독립된 단계별 시험 재생을 구현했다. 실제 12/03 편성은 수정하지 않았다. settings 원자적 수정, 관리자 인증, 백업 파일 복원, 패키지 브라우저·본체 회귀를 격리 검증했다. [운영 게시 증거](operations/PHASE_6D_MANUAL_ALPHA_RELEASE.md) · [후보 사용법 및 QA](operations/PHASE_6E_RACING_CONTROL.md) · [Draft PR #23](https://github.com/darkkyoung/Holocron/pull/23) · [최종 HEAD의 검사](https://github.com/darkkyoung/Holocron/pull/23/checks)

계층형 아카이브와 성능 최적화 방향은 [로드맵](ROADMAP.md)에 기록했다.

## Phase 6-C · 간소화 Premiere 후보

PR #20 엔진과 장면 projector를 재사용했다. 합성 1경기 재현 hash 일치, 7경기 입력 생성 및 실제 빌드의 관리자 3D·재접속·FINAL/Replay와 본체 회귀를 검증했다. 시험 경기는 영속 공식 시즌 기록을 작성하지 않는다. [봉인·실행·검증 및 승인 범위](operations/PHASE_6C_MANUAL_PREMIERE.md) · [Draft PR #22](https://github.com/darkkyoung/Holocron/pull/22) · [최종 HEAD와 CI](https://github.com/darkkyoung/Holocron/pull/22/checks)

## Phase 6-B · Hosted Private Alpha 게시 보류

운영 v100과 PR #20 HEAD를 대조했다. Linux 로컬에서 8명·10랩 본경기 생성 CPU가 12개 표본 모두 10ms를 넘었다. Workers Free의 실제 scheduled CPU와 별개로 기록했다. 운영 게시·리소스 생성·hosted 경기 0건. 계정 연결과 비용 조건이 확보되면 커스텀 미니 시즌 1경기로 실제 준비부터 Replay까지 검증한다. [측정 재현과 운영 판단](operations/PHASE_6B_HOSTED_ALPHA.md)

[Draft PR #21](https://github.com/darkkyoung/Holocron/pull/21) · [감사 커밋 115457e의 CI 46825885138](https://github.com/darkkyoung/Holocron/actions/runs/46825885138) · [최종 HEAD와 검사](https://github.com/darkkyoung/Holocron/pull/21/checks)

## 2026-12-02 · Phase 6-A 런타임 로그 운영 및 Racing 통합

오류 조회 PR #19를 v100으로 1회 게시하고 두 관리자 보고서의 JSON과 익명 API 차단, 뉴스·작품·퀴즈, 백업 보존을 확인했다. 기존 원장 589건을 보존했고, 추가 보상 33건 전부가 지갑 증가액에 대응했다. 일반 방문자에게 공개된 본체의 Racing은 COMING SOON이다. [운영 배포 증거](operations/PHASE_6A_RUNTIME_RELEASE.md)

별도 [Draft PR #20](https://github.com/darkkyoung/Holocron/pull/20)에서 구버전 기록과 v0.14 8명·10랩 엔진, 역할별 편성, Premiere 생성기·reader 및 WebGL 관람 경로를 재사용했다. 기존 core exporter와 0000~0020을 유지했다. 관리자 메뉴의 중복 오류 링크를 정리했다. 격리 Worker에서 권한 확인부터 3D 중계·시상·다시보기와 저장소 복구까지 재현했다. PR #18의 장기 경제 구상은 설계 문서로만 반영했다. [Racing QA](operations/PHASE_6A_RACING_QA.md) · [리소스 조사](operations/PHASE_6A_RACING_OPERATIONS.md) · [후보 CI](https://github.com/darkkyoung/Holocron/pull/20/checks)

## 2026-12-02 · Phase 5-B 진단 운영 v99 및 오류 기록 개발

CI 검증된 PR #17의 331개 경로와 migration 입력을 대조해 v99로 게시했다. 14:31·14:34 KST 백업에서 기존 Credit 원장 모든 필드와 신규 보상 +33을 대조했다. 운영 관리자 진단·공개 화면·익명 접근을 확인했다. 후속 개발에서는 API·D1·거래·수집·인증·AI/Racing 오류를 고정 코드로 기록하고, 관리자에게 최근 그룹 조회와 내보내기를 제공한다. 클립보드 권한 거부 시 수동 복사 대안까지 격리 Chromium에서 검증했다. [운영 증거와 오류 기록 검증](operations/PHASE_5B_RUNTIME_LOGGING.md)

## 2026-12-02 · Galactic Racing 장기 경제 구상

소유자는 가상 팀 주식을 발행·거래해 팀 자금을 마련하고 차량 외관과 방송 연출을 발전시키는 구상을 제안했다. Credit 발행·소각과 거래에 따른 자금 이전을 구분해 기록했다. 거래 규칙과 게임 서버 연동의 보안·플랫폼 정책 검토는 방송 안정화 이후의 과제다. [장기 경제 구상](racing/GALACTIC_STOCK_EXCHANGE_VISION.md) · [소유자 구상 PR #18](https://github.com/darkkyoung/Holocron/pull/18)

## 2026-12-02 · Phase 5-A 관리자 진단 개발

운영 v98 게시와 기준선 검증을 마친 뒤 별도 브랜치에서 관리자 수동 페이지·API를 구현했다. 기존 수집 상태와 인증 모듈을 재사용하고 v10 스키마 및 Credit 정합성을 읽기 전용으로 검사한다. 보고서에는 고정 코드와 관측 가능한 근거만 들어간다. 복사·JSON 내보내기 및 합성 장애 검증을 완료했다. Production 추가 배포는 별도 승인 대상이다. [진단 설계·검증](operations/PHASE_5A_SYSTEM_DIAGNOSTICS.md) · [본체 운영 기록](operations/PHASE_5A_CONTROLLED_RELEASE.md)

## 2026-12-02 · Phase 5-A 본체 v98 운영 게시

13:56 KST 일관 백업 3,211행과 기존 미결 의무를 확인한 뒤 13:57 KST v98 게시 성공을 확인했다. 운영 권한·환경 변경 없이 승인된 1회를 사용했다. 사후 백업 3,292행을 격리 복원하고 기존 원장 522건 전체를 대조했다. 뉴스 검색·작품·퀴즈·관리자·Credit·AI OFF·Racing COMING SOON과 홈 정적 자산 37개의 일치를 확인했다. [세부 관측과 한계](operations/PHASE_5A_CONTROLLED_RELEASE.md) · [감사 PR](https://github.com/darkkyoung/Holocron/pull/16)

## 2026-12-02 · Phase 5-A 운영 게시 사전 점검

운영 v97 원복 대상과 후보 #12의 ZIP·COMMIT·325개 파일을 대조했다. 13:37 KST 새 백업 3,211행의 validate/plan과 메모리 DB 복원에 성공했다. 기존 원장 521건 보존, 정상 reward 1건(+1), 조회 시점 미결 거래 0건을 확인했다. 공식 패키징이 manifest 끝에 LF 1바이트를 추가한 사실을 찾아 새 버전 저장·게시 전에 중단했다. v97이 계속 서비스 중이며 hosted 사후 점검과 진단 기능 개발은 대기 중이다. 운영 설치 Journal·전체 DDL·pending migration은 소유자가 위험을 수용한 UNKNOWN이다. [검증값과 중단 기록](operations/PHASE_5A_CONTROLLED_RELEASE.md) · [감사 Draft PR](https://github.com/darkkyoung/Holocron/pull/16)

## 2026-12-02 · Phase 4-D.2 독립 Sites 리허설

소유자가 포함 사용량 사용 및 새 프로젝트에서의 사전 확인을 명시해 1차 기록을 갱신했다. 새 사이트의 허용 사용자는 소유자 1명이다. v97 저장 버전 1, 배포 ID 없음. #12의 실제 목적지 패키지를 대조했다. 새 프로젝트의 공식 D1 조회는 저장 후에도 바인딩 0건이어서 게시·합성 데이터 입력·hosted 원복은 미실행이다. [4-D.2 결과와 재개 조건](operations/PHASE_4D2_HOSTED_REHEARSAL.md) · [감사 PR](https://github.com/darkkyoung/Holocron/pull/15) · [감사 Checks](https://github.com/darkkyoung/Holocron/pull/15/checks) · [동결 후보 CI](https://github.com/darkkyoung/Holocron/actions/runs/46790934411)

## 2026-12-02 · Phase 4-D.1 · 과거 게시·DB 장애 모형·Worker 원복

Sites 97개 버전의 최신 게시 시도(성공 93·실패 4)를 각각 소스와 연결했다. 역사 백업 6개의 시간과 행을 대조했다. v89 도입 전후 기존 원장 403건과 v90~v97 재게시 구간의 기존 원장 431건이 보존됐다. 실제 후보 SQL의 부분 적용·재실행 차이를 재현했고 합성 D1을 계속 사용한 세 Worker 실행에서 뉴스·관리자 백업 200 및 DDL·전체 행 동일을 확인했다. 운영 배포와 신규 사이트 생성은 미실행이다. [감사 PR](https://github.com/darkkyoung/Holocron/pull/14) · [감사 Checks](https://github.com/darkkyoung/Holocron/pull/14/checks) · [상세 보고서·승인 요청안](operations/PHASE_4D1_ALTERNATIVE_VERIFICATION.md) · [배포 이력 97건](operations/PHASE_4D1_SITES_HISTORY.csv) · [후보 CI](https://github.com/darkkyoung/Holocron/actions/runs/46790934411)

## 2026-12-02 · Phase 4-D / 12월 3~4일 결정 자료

승인 검토 대상은 [#12 최종 `98dd02a792f36c05902363660af5992bdbc438ad`](https://github.com/darkkyoung/Holocron/pull/12)와 [보관 빌드 15561267905](https://github.com/darkkyoung/Holocron/actions/runs/46790934411/artifacts/15561267905)다. ZIP과 내부 체크섬을 직접 대조하고 같은 바이트에서 Chromium 13건·합성 계정·퀴즈·Credit·관리자 v10 백업을 확인했다. 운영 Wallet 165개·Ledger 521건은 12/02 백업과 일치했고 조회 시점 미결 상태는 0건이다. 실제 설치 Journal·전체 DDL·후보별 pending 0은 BLOCKED다. 운영은 v97 유지, 후보 배포는 보류한다. [최종 증거·지원 요청안·결정표](operations/PHASE_4D_FINAL_ACCEPTANCE.md) · [후보 CI](https://github.com/darkkyoung/Holocron/actions/runs/46790934411)

## 2026-12-02 · Phase 4-C 본체 출시 후보

운영 v97 원본을 GitHub tree 전체로 대조해 본체 후보를 분리했다. 12/02 백업 3,208행이 메모리 DB에서 재현됐다. 역사적 원장 489건은 모두 보존됐고 운영 원장 521건도 백업과 일치했다. 실제 설치 DDL과 무변경 배포 승인은 미결이다. [PR #12](https://github.com/darkkyoung/Holocron/pull/12) · [Checks](https://github.com/darkkyoung/Holocron/pull/12/checks) [4-C 후보·검증 및 배포 순서](operations/PHASE_4C_CORE_RC.md) · [구현 15e8497](https://github.com/darkkyoung/Holocron/commit/15e8497b8ab5988a8722a474b462bddd60b8c586) · [최초 CI · 개발선 버전을 기대한 테스트 수정 전](https://github.com/darkkyoung/Holocron/actions/runs/46789909522)

격리 Worker에서 정적 JS·CSS 404를 재현해 기존 허용 경로의 GET/HEAD에 ASSETS를 연결했다. 뉴스 화면의 Credit 초기화와 검색 상호작용을 포함해 13개 Chromium 시나리오가 통과했다. [앱 구현 982a3be](https://github.com/darkkyoung/Holocron/commit/982a3be0a647d96ceb0b5f5629b09c4e7ccbb5a1) · [해당 구현 CI](https://github.com/darkkyoung/Holocron/actions/runs/46790805058) · [후보 빌드 및 최종 CI](https://github.com/darkkyoung/Holocron/pull/12/checks)

## 2026-12-01 · Phase 4-B / Phase 4-A 인계

4-B에서 본체와 Racing 출시를 분리했다. 새 시즌은 사전 생성형 Premiere, 웹 관람은 관리자 Private Alpha, 일반 방문자는 COMING SOON이다. 회원 AI 공유 일일 40회 제한을 해제했으며 Provider는 OFF다. 실제 운영 배포와 DB 감사는 미결이다. [4-B 구현·재현 절차](https://github.com/darkkyoung/Holocron/blob/40c527deb5b3fd6e3eba0631bff7c51ecc2c2c15/docs/racing/PHASE_4B_PREMIERE.md) · [PR #11와 최종 검증](https://github.com/darkkyoung/Holocron/pull/11/checks)

4-B 구현은 [`159f8709ea00f9f2d0578e5942074dea6d13d8d2`](https://github.com/darkkyoung/Holocron/commit/159f8709ea00f9f2d0578e5942074dea6d13d8d2)에서 확인할 수 있다. 격리 Chromium에서 예선 공개 전 객체 조회 0회, 정각 WebGL 본경기, 관리자 로그아웃 후 관람 종료를 확인했다. [구현 커밋 CI](https://github.com/darkkyoung/Holocron/actions/runs/46582554245)

직전 4-A는 PR #10 `36a58763bbae925c0c9b2b135fe3d03ea4962d90`에서 무료 AI, 비회원 KST 3회, 관리자 제재, 기존 Credit 보존을 검증했다. [4-A 기록](operations/PHASE_4A_FREE_AI.md) · [3-A~4-B 단계별 PR·SHA·CI와 미결 사항](PROJECT_HANDOFF.md)

- [2026-10-18 Phase 9D-F.1 — Dynamic Credit Policy release preflight; browser pending / Production NO-GO](devlog/2026-10-18-credit-policy-release-preflight.md)

## 2026-10-18 — Dynamic Credit Policy & AI Budget Control

Canonical-only Admin policy editor, atomic dynamic rewards/prices, original-debit refunds and durable KST monthly Assistant budget. Additive 0019 / backup v7; historical contracts and frozen evaluation records preserved. Production deployment/migration/provider calls/AI activation not performed. [구현·검증·배포 전제](devlog/2026-10-18-dynamic-credit-policy.md)

## 2026-10-18 — E.3.2 smoke failure investigation

사용자 WSL2의 P07 INVALID_OUTPUT 보고를 조사하고 기존 검증 경로에 원문 없는 내부 단계·reason·schema 경로 진단을 추가했다. 실호출 원인은 미확정이며, 합성·local D1 검증과 실제 smoke 결과를 구분한다. 기존 3회 비용과 승인 만료를 보존하며 새 candidate hash의 live 실행은 차단된다. [조사·검증·후속 승인 조건](devlog/2026-10-18-smoke-output-investigation.md).

## 2026-10-17 — Phase 9D-E.3.1 closed evaluation preparation

기존 generation 서비스·local D1를 재사용하는 실행 가능한 dry-run/mock 평가 runner, 공개 아카이브 30개 + 합성 16개 사전 기준, 재개 가능한 총호출·비용 보호 및 수동 평가표를 추가한다. 실제 Provider 호출·Production 변경·AI 활성화는 하지 않는다. 실모델 품질과 키/지출/출력 보관 승인은 별도 gate다. [구현·검증·제한](devlog/2026-10-17-closed-provider-evaluation.md).

## 2026-10-17 — Mobile News-first UI polish (canonical-only)

모바일 News 첫 화면에서 소개·대형 안내·Feedback 선행 영역을 압축/재배치하고, 공통 Header의 단일 Credit 상태를 로고 옆 배지로 표시한다. 기존 검색·Work·카테고리 상태는 한 explorer에 유지한 채 우상단 아이콘으로 접어 사용한다. PC와 Credit 정책·뉴스 데이터·AI는 유지한다. 격리된 D1 합성 기사와 실제 Playwright 검증을 위한 Actions 경로를 추가했다. [구현·검증 상태](devlog/2026-10-17-mobile-news-first.md). Production 배포는 수행하지 않았다.


## 2026-10-17 — E.2 실제 운영 화면·Account 확인, 최종 증거 일부 대기

정상 방문의 자동 보상·Analytics 부수효과를 사용자가 승인한 뒤 기존 Google Account 브라우저 세션으로 News 검색/기사 펼침, Works 필터, Quiz 공개 콘텐츠, Roadmap, 관리자 로그인 보호 및 실제 COMING SOON을 확인했다. Account는 정상 출석 +1로 6→7 CR이 되었으며 기존 73개 원장 행 보존·신규 1건·총 74건/25개 지갑 정합성을 읽기 전용으로 확인했다. AI spend/admissions는 0이다. Quiz 대표 이미지 미로드와 일부 선택지 placeholder는 원인 미확정의 콘텐츠 표시 이슈로 기록했다.

**데이터 acceptance PASS 유지, 전체 E.2는 실제 Assistant POST disabled 응답과 Production 모바일 폭 확인이 없어 BLOCKED다.** 현재 브라우저 도구에는 임의 same-origin POST와 viewport 조정 기능이 없다. 기존 로컬 QA나 GET 응답을 대체 증거로 쓰지 않는다. 추가 배포/migration·Provider 호출·AI 활성화는 없으며 문서만 갱신한다. [실제 관측과 남은 확인](devlog/2026-10-17-controlled-production-migration.md#2026-10-17-final-service-continuation--authorized-normal-visits). 아래 기록은 당시 승인 범위와 결과를 보존한다.


## 2026-10-17 — E.2 post-v82 backup·데이터·Credit 감사 PASS

새 관리자 원본 v6/0018의 validate/plan과 14개 데이터셋 행 단위 비교를 통과했다. 기존 행의 변경·삭제는 0이며 원장 58건이 모두 동일하다. 신규 Guest 지갑 5개와 정상 보상 15건으로 지갑 25개·원장 73건이 되었고 Account는 6 CR 그대로다. public v82·환경 revision 40·AI OFF·비어 있는 admissions를 확인했다. 실제 브라우저에서 관리자 로그인 보호와 Assistant GET 메서드 거부도 확인했다.

**전체 E.2는 운영 화면 검증 한계로 BLOCKED 유지다.** 최신 지시는 Production 데이터 변경을 금지하므로 자동 방문 보상/Analytics POST를 유발하는 화면을 열지 않았다. 읽기 전용 HTTP 경로는 Cloudflare 403/1010이고, 현재 브라우저에는 요청 차단 기능이 없다. COMING SOON 실제 렌더링·POST disabled·Google 재로그인 등은 미검증으로 남긴다. 백업 시각은 배포 약 2시간 45분 뒤이며 즉시 snapshot이라고 주장하지 않는다. 추가 배포·migration·Production 데이터 변경·Provider 호출·AI 활성화는 없다. [증거와 남은 gate](devlog/2026-10-17-controlled-production-migration.md).


## 2026-10-17 — Phase 9D-E.2 controlled deployment, post-backup gate pending

사용자가 새로 제공한 v4/0016 원본의 validate/plan·원장 감사·이전 백업 행 단위 비교를 통과했다. 51개 회귀 suite와 lint/tsc/build/diff-check를 재실행한 뒤 canonical tree를 최신 Sites 이력 위에 동일하게 반영했고, 승인된 한 번의 정상 배포가 공개 v82에서 성공했다. 0017/0018 패키지 해시를 확인했으며 배포 후 assistant_admissions가 나타났다. AI OFF·환경 revision 40·접근 정책은 그대로다. **즉시 v6/0018 관리자 백업 첨부와 데이터 보존 감사가 아직 필요하므로 전체 E.2 acceptance는 BLOCKED다.** 실제 Provider 호출·임의 SQL·restore·추가 배포는 없다. [배포 증거와 남은 검증](devlog/2026-10-17-controlled-production-migration.md).

> 기록 범위: 2026-06 ~ 2026-10-14  
> 기준 canonical: `b105cabdf43b1cf29b101b0cde7107c5e3ee1f44` (`Design grounded HOLOCRON AI Assistant`)  
> 목적: 커밋만으로는 남기 어려운 **문제 인식 → 대안 검토 → 결정 → 구현 → 검증 → 후속 영향**을 보존한다.

이 문서는 단순한 changelog가 아니다. HOLOCRON을 만들면서 어떤 생각을 했고, 어디서 막혔으며, 왜 지금의 구조를 선택했는지를 복원하는 개발 연대기다.

HOLOCRON의 시작은 현재 repository가 만들어진 9월이 아니다. 6월 데이터베이스 과제에서 만든 StarTrack이 오픈소스SW 과제로 확장되고, 아주빌드 AI 해커톤에서 실제 서비스에 가까운 기능을 빠르게 추가한 뒤, 첫 번째 코드베이스의 구조적 한계를 겪으면서 9월 Astra 기반 V2 rewrite로 이어졌다. 이 **과제 → 해커톤 → V1 → V2**의 계보를 프롤로그부터 기록한다.

6~9월 초 일부 맥락은 당시 대화와 이전 repository history를 함께 바탕으로 복원했다. 9월 13일 이후는 대화 기록과 canonical commit history, 현재 제품/운영 문서를 함께 대조했다. 정확한 commit으로 확인할 수 없는 판단은 상세 문서에서 구현 사실과 구분한다.

## 2026-10-15 — Phase 9C.2 private acceptance completed

CASE-free 0016의 한 번의 controlled retry가 v79에서 성공했다. 이후 실제 Google callback 실패를 workerd의 `fetch redirect:error` 미지원으로 재현하고, canonical에서 manual redirect + 3xx 거부 및 실제 Miniflare Worker regression을 추가했다. v81에서 Google 로그인, Guest 3 CR 이전, 첫 로그인 +3, 같은 날 중복 방지 및 logout/relogin 후 6 CR 유지를 확인했다. 전체 42 test:*와 lint/tsc/build/diff-check PASS. 즉시/최종 v4 백업 validate/plan PASS, 기존 legacy row 전부 보존, 최종 Production export 원장 read-only audit PASS. 모바일·독립 다중 기기·날짜 경계 live 검증은 미실시다. 지원된 desktop 범위의 9C.2 private acceptance를 완료했으며 다음 Phase 9D는 미시작이다. [상세 운영 증거](devlog/2026-10-15-private-account-acceptance.md).

## 2026-10-16 — Phase 9D-A grounding/retrieval foundation

현재 공개 90일 D1 스냅샷과 deterministic Story 검색, 최대 3개 Article 근거, 변경 감지 fingerprint 및 10분 opaque receipt를 구현했다. 기존 Story/Work/source projection을 재사용하고 seed fallback·쓰기·provider·Credit 지출은 연결하지 않았다. 별도 7일 cookie는 receipt의 브라우저 바인딩일 뿐 Account/Guest identity를 대체하지 않는다. API는 기본 비활성, launcher는 COMING SOON이다. 사용자에 따르면 Site 접근은 전체 공개로 변경됐으며, 이번 작업은 canonical 구현/테스트만 수행한다. [구현·검증·제한](devlog/2026-10-16-assistant-retrieval-foundation.md).

## 2026-10-16 — Phase 9D-B atomic admission foundation (acceptance BLOCKED)

운영 admission과 기존 Credit prepared mutation을 한 D1 batch로 결합하고 SQL invariant로 부분 커밋을 거부했다. session/network/global quota, 비용 예약, lease, 재전송 방어와 보상 환불, additive 0017 및 v5/14 durable dataset 호환성을 구현했다. 실제 D1에서 Guest cap 및 이전 후 retired wallet의 전액 환불 충돌이 재현되어 해당 acceptance와 미해결 행의 48시간 retention은 BLOCKED다. 기존 Credit 규칙은 바꾸지 않았고 부분 환불을 성공으로 기록하지 않는다. provider 호출·Production 배포·AI 활성화·9D-C 착수는 없다. [구현·증거·정책 결정 필요 사항](devlog/2026-10-16-assistant-admission-foundation.md).

## 2026-10-16 — Phase 9D-B.1 refund safety (acceptance BLOCKED)

승인된 초기 Account-only AI 지출 정책을 service와 원자적 D1 admission/debit 양쪽에 적용했다. Guest는 로그인 필요 오류로 차단되며 보상·무료 검색·기존 이전 규칙은 유지된다. 잘못된 사용량 메타데이터도 환불을 막지 않게 했고, 실패 완료 및 cleanup은 원래 차감의 전액 환불 원장 증거를 확인한다. 실제 D1에서 일반 Account 환불·중복·실패 복구·보존·원장 정합성을 검증했다. 다만 `MAX_SAFE_INTEGER` 근처에서 정상 보상 또는 Guest 이전이 환불 여유를 소진하는 사례가 재현되어 **9D-B는 BLOCKED 유지**다. 미해결 의무는 48시간 후에도 보존한다. 0017/v5·Credit 기반·Production·COMING SOON은 변경하지 않았다. [상세 검증과 남은 제품 결정](devlog/2026-10-16-assistant-refund-safety.md).

## 2026-10-16 — Phase 9D-B.2 numeric refund headroom (reward-policy BLOCKED)

공통 Credit prepared mutation에 미정산 AI 환불 잔액과 원장 sequence 슬롯 예약을 추가했다. 모든 보상·일반 credit·첫 로그인·Guest 이전이 같은 SQL 검사를 거치며, 자기 요청의 전액 환불만 해당 예약을 소비한다. 잘못된 failed 표시만으로 예약을 해제하지 않고 기존 durable 환불 증거를 재사용한다. 실제 D1 잔액 경계와 SQL sequence 모의 경계, 다중 미정산·복구·이전 경합·원장 감사를 검증했다. 0016/0017 및 v5는 그대로이며 신규 runtime은 0017을 전제로 한다. 다만 예약 때문에 거절된 출석/Quiz는 claim을 소비하지 않아도 날짜·공개 상태가 바뀌면 원래 보상을 다시 청구할 수 없어 **9D-B는 BLOCKED 유지**다. 소급/이연 보상 정책을 임의로 만들지 않았다. [수치 불변식·검증·최소 제품 결정](devlog/2026-10-16-assistant-numeric-headroom.md).

## 2026-10-16 — Phase 9D-B.3 capacity-first refunds (Account migration BLOCKED)

승인된 정책에 따라 일반 보상을 우선하는 capacity-first 환불로 전환했다. B.2의 잔액 예약을 제거하고, 기존 0016이 허용하는 Guest 부분/0 환불은 요청액 전체를 소진한 terminal 결과로 정산한다. 적용액·포기액·전액 여부를 구분하며 나중에 공간이 생겨도 재환불하지 않는다. Account-only AI 지출과 별도 sequence 슬롯 보호는 유지했다. Account 부분 환불은 0016의 applied=requested 및 v4/v5 원장 감사 규칙과 충돌하므로 승인되지 않은 migration을 만들지 않고 **9D-B BLOCKED**를 유지한다. 과거 B/B.1/B.2 실패 기록은 그대로 보존했다. [검증 결과·최소 migration 제안](devlog/2026-10-16-assistant-capacity-first-refunds.md).

## 2026-10-16 — Phase 9D-B.4 Account partial refunds (local acceptance COMPLETE)

별도 승인된 additive 0018로 Credit INSERT audit trigger의 Account refund 적용액 규칙만 변경했다. 0016/0017은 그대로이며, 임시 쓰기 차단 guard와 D1 batch rollback으로 교체 중 안전성을 검증했다. Account 전액·부분·0 환불은 요청액 전체를 소진하고 적용액/영구 포기액을 구분하는 terminal 결과로 처리한다. 일반 보상·Guest cap·Account-only AI·sequence 슬롯 보호는 유지했다. 백업 v6/0018만 새 Account 환불 효과를 허용하며 역사적 v1–v5 검증은 그대로다. 실제 로컬 D1 migration/경합/복구/원장 감사와 **47/47 test:* 및 lint/tsc/build/diff-check PASS**로 승인된 정책의 **9D-B 로컬 구현 acceptance를 COMPLETE**로 기록한다. Production acceptance는 주장하지 않는다. Provider 호출·Production 배포·AI 활성화는 없고 COMING SOON 및 기존 공개 Site 접근을 유지하며 9D-C는 미시작이다. [B.4 migration·환불·백업·검증 상세](devlog/2026-10-16-account-partial-refund-acceptance.md).

## 2026-10-16 — Phase 9D-C grounded generation (local acceptance COMPLETE)

기존 A의 receipt/primary snapshot과 B의 Account-only 원자 차감·capacity-first 환불 위에 엄격한 generate API, 전용 provider profile, 단일 Responses 요청, 실제 o200k tokenizer와 구조·인용·support 검사 및 최종 D1 freshness를 연결했다. 실제 provider 호출 없이 로컬 D1과 workerd에서 5/7/15 CR, 중복·실패·부분/0 환불·응답 유실·복구를 검증했다. **49/49 test:* 및 lint/tsc/build/diff-check PASS**, 새 generation 1,422개/provider 84개 assertion PASS로 9D-C 로컬 구현 acceptance를 COMPLETE로 기록한다. 의미적 사실 보장과 브라우저 전달 원자성은 주장하지 않는다. 0016–0018/백업 v6는 그대로이며 Production·공개 Site·COMING SOON은 유지하고 9D-D는 시작하지 않았다. [공식 모델 조사·구현·최종 검증 및 한계](devlog/2026-10-16-assistant-generation-foundation.md).

## 2026-10-16 — Phase 9D-D assistant workspace (canonical-only local checkpoint)

서버 기능 플래그가 켜진 환경에 한해 `/assistant`의 질문/영상 구성 두 모드와 News launcher 연결을 구현했다. 무료 검색 후 명시적 Story 선택, 실제 근거 기사 확인, Account-only 5/7/15 CR 비용 고지와 단일 생성 요청, D1 기반 인용과 확실성 표시, 취소·근거 변경·환불 정산 상태를 화면에 연결했다. 플래그 기본 OFF의 COMING SOON과 기존 공개 Site 코드는 유지한다. 스키마·백업·Credit·provider profile 변경, 실제 provider 호출, Production 배포는 없다. [구현·검증·미검증 범위](devlog/2026-10-16-assistant-workspace.md).

## 2026-10-16 — Phase 9D-D.1 assistant UI state consistency

생성 당시 입력과 현재 폼이 달라지면 이전 결과임을 표시하고 복사를 숨긴다. 질문/필터는 기존 dirty gate로 재검색을 요구하지만 문체/초안 옵션만 바뀌면 유효한 receipt와 선택을 유지해 별도 명시적 생성이 가능하다. visibility 숨김 기록은 한 번의 hidden→visible 전환에서 소비해 새 검색 후 잘못된 stale 판정을 막는다. [상세 회귀 증거](devlog/2026-10-16-assistant-workspace.md).

## 2026-10-16 — Phase 9D-E.1 Production preflight (NO-GO)

최신 canonical `c272f1e`와 실제 성공한 Chromium 실행을 대조하고, 읽기 전용 Sites 도구로 public v81·성공 deployment·Account/Credit 테이블 존재·assistant_admissions 부재를 확인했다. 최근 scheduled collection도 success로 확인했다. 0017/0018의 CASE-free parser·trigger 교체·Credit/backup 계약을 재검토했지만 fresh 관리자 백업 접근은 자동 승인 검토에 차단되어 운영 원장 감사와 데이터 보존 baseline은 미확인이다. **migration 승인 요청 및 실행은 NO-GO**다. 임시 guard 중단 시 Credit 쓰기 차단, 코드 rollback과 DB 복구의 차이, 공개 Site에서 global AI flag를 켤 때의 노출 범위를 문서화했다. Production 변경·provider 호출·AI 활성화는 없다. [E.1 증거·중단 조건·향후 승인 계획](devlog/2026-10-16-production-migration-preflight.md).

## Repository lineage

- Database assignment — [darkkyoung/starwarsArchive](https://github.com/darkkyoung/starwarsArchive)
- Open Source SW assignment — [darkkyoung/HolocronArchive_FOSS](https://github.com/darkkyoung/HolocronArchive_FOSS)
- V1 / hackathon expansion — [darkkyoung/HolocronArchive_Latest](https://github.com/darkkyoung/HolocronArchive_Latest)
- V2 / current canonical — [darkkyoung/Holocron](https://github.com/darkkyoung/Holocron)

## 기록 상태

- **Implemented** — canonical 코드에 반영됨
- **Production verified** — 실제 배포/Production에서 확인됨
- **Design** — 설계는 확정되었으나 구현 전
- **Concept** — 대화에서 검토 중이며 제품 규칙으로 확정되지 않음
- **Pending** — 구현되었지만 실제 환경 검증이 남음

## 전체 흐름

| 기간 | 핵심 전환 | 상세 기록 |
| --- | --- | --- |
| 06 ~ 09-13 | DB 과제 StarTrack → 오픈소스SW → 아주빌드 AI 해커톤 → V1 구조 한계 → Astra V2 rewrite | [Prologue](devlog/2026-06_to_09-prologue.md) |
| 09-01 ~ 09-13 | V1 후반부 모바일/CSS, SWNN, 개발 방식 병목, V2 전환 직전 | [Origin](devlog/2026-09-01_to_09-13-origin.md) |
| 09-13 ~ 09-22 | Product/engineering 규칙 확정, News core, Story stack, 관리자 override, 인증 | [Rewrite & News Core](devlog/2026-09-13_to_09-22-rewrite-and-news-core.md) |
| 09-23 ~ 09-30 | Works, TMDB 보조, scheduler, feedback/analytics, Quiz, Roadmap, beta-ready UX | [Beta Build](devlog/2026-09-23_to_09-30-beta-build.md) |
| 10-01 ~ 10-11 | Public Beta 운영, 수집 공백/복구, Collection Health, SWNN image incident, D1 backup | [Beta Operations](devlog/2026-10-01_to_10-11-beta-operations.md) |
| 10-12 ~ 10-13 | Phase 9A Works↔News, Phase 9B Featured Hero, Phase 9C grounded AI 설계 | [Phase 9](devlog/2026-10-12_to_10-13-phase9.md) |
| 10-13 | AI 비용 우려에서 Account/Credit/Notification 개념으로 확장 | [Account & Credit Concept](devlog/2026-10-13-account-credit-notification-concepts.md) |
| 10-14 | Credit 가격/보상 확정, Account cap 제거, Galactic Racing 시즌/예측/시뮬레이션/미술 구조 설계 | [Credit & Galactic Racing](devlog/2026-10-14-credit-and-galactic-racing.md) |
| 10-14 | 별도 Guest identity, Account/Credit ledger 기반과 백업 v4 구현; 보상·로그인은 후속 단계 | [Account/Credit Foundation](devlog/2026-10-14-account-credit-foundation.md) |
| 10-14 | Guest 방문·KST 출석·Quiz 첫 제출 보상과 잔액 UI 구현; atomic batch와 동시성 검증 | [Guest Credit Rewards](devlog/2026-10-14-guest-credit-rewards.md) |
| 10-15 | Google 최소 OIDC 로그인, Account session, 원자적 Guest 이전과 기기 간 동시성·보상 연속성 | [Google Login & Migration](devlog/2026-10-15-google-login-account-migration.md) |

| 10-15 | Production pre-backup·secret 준비, SQL splitter 회귀 수정; hosted migration v77/v78 실패로 acceptance 중단 | [Private Acceptance Checkpoint](devlog/2026-10-15-private-account-acceptance.md) |

## 프로젝트를 바꾼 주요 결정

### 1. 과제를 버리지 않고 다음 과제와 해커톤의 기반으로 재사용
데이터베이스 과제의 PostgreSQL/Flask StarTrack은 오픈소스SW 입문 과제에서 JSON/Ollama 기반으로 변형됐고, 다시 아주빌드 AI 해커톤에서 자동 수집·topic grouping·admin이 있는 V1으로 발전했다. 현재 HOLOCRON의 핵심 기능 대부분은 이 반복적인 재해석 속에서 생겼다.

### 2. Prototype을 계속 덧대지 않고 V2로 다시 설계
V1은 빠르게 기능을 확인하는 데는 좋았지만 Flask/JSON/subprocess/큰 `app.py` 중심으로 책임이 뒤섞이기 시작했다. 기능을 하나 추가할 때 다른 부분이 같이 흔들리는 문제가 보이자, 기존 코드를 계속 수선하는 대신 Astra를 이용해 새 HOLOCRON을 V2 rewrite로 만들었다.

이후의 핵심 원칙은 `AGENTS.md`의 한 문장으로 정리됐다.

> **Move fast without making the next change slower.**

### 3. “뉴스 기사 목록”이 아니라 “같은 사건을 묶는 Story archive”
여러 매체가 같은 사건을 반복 보도하는 Star Wars 뉴스의 특성 때문에 URL별 카드 목록만으로는 사용자 경험이 좋지 않았다. 따라서 substantially same event만 같은 topic으로 묶고, 가장 이른 게시물을 대표로 두며, 나머지 매체를 physical card stack으로 보여주는 방향을 택했다.

### 4. 자동화보다 관리자 판단이 우선
AI 요약, topic matching, source filtering은 운영을 빠르게 하지만 오판할 수 있다. 그래서 merge/split/exclude/restore/title override 등 관리자의 의사결정은 영속적으로 남고, 이후 자동화가 덮어쓰지 않는다는 원칙을 프로젝트 전반에 적용했다.

### 5. 호스팅 제약은 우회하되 기존 시스템을 갈아엎지 않음
Sites native Cron이 원하는 형태로 동작하지 않자 scheduler 전체를 새 플랫폼으로 옮기지 않았다. GitHub Actions가 기존 authenticated endpoint를 호출하고, 기존 collection service와 D1을 그대로 사용하는 구조로 바꿨다.

### 6. Beta 운영 문제를 “일회성 수동 수정”으로 끝내지 않음
StarWars.com/SWNN discovery, 오래된 기사 공백, 이미지 누락, zero-discovery health 등 Production 이슈가 발생할 때마다 단순 재수집보다 recovery/backfill/health 관측과 같은 재사용 가능한 운영 도구를 추가했다.

### 7. AI Assistant는 일반 Star Wars chatbot이 아님
Phase 9C에서 AI Assistant는 HOLOCRON의 현재 public archive를 근거로 답하는 도구로 정의했다. runtime scraping, embeddings, vector DB, model-memory 기반 사실 답변은 MVP에서 제외했다. 대본 작성도 사용자가 Story를 직접 선택한 뒤에만 생성한다.

### 8. Credit을 제한만 하지 않고 재미있는 sink로 순환
AI 사용량을 제한하기 위해 시작한 Credit이 출석/Quiz 보상으로 쌓이면 단순 100 CR cap은 적극적인 사용자에게 더 이상 보상이 없는 상태를 만든다. 그래서 logged-in account cap을 없애고 하루 한 번 열리는 Galactic Racing의 우승/시즌 예측을 장기 Credit sink로 설계했다. Racing은 real-money 기능이 아니라 HOLOCRON 내부 non-cash Credit 참여 기능이며 market당 최대 30 CR로 bounded된다.

### 9. 3D 레이스를 물리게임이 아니라 동기화된 방송으로 정의
8대 차량의 결과를 viewer마다 실시간 물리 계산하지 않는다. 서버가 race 시작 시 seed 기반 simulation을 한 번 실행해 result/event timeline/camera cues를 만들고, 모든 browser가 같은 timeline을 현재 시각에 맞춰 3D로 재생한다. 이 결정 덕분에 Replay가 자연스럽게 생기고, 2D billboard racer + low-poly 3D track + map-specific event table 같은 저비용 미술/연출 전략도 가능해졌다.

## 현재 상태 — 2026-10-15

- Phase 9A Works ↔ News: **완료**
- Phase 9B Featured Work Final Hero: **구현/배포 완료**, 일부 실제 browser acceptance는 별도 확인 필요
- Phase 9C Grounded AI Assistant: **설계 완료, 구현 전**
- 현재 AI launcher: 여전히 **COMING SOON**
- Account/Credit: **9C.2-A/B/C 구현·로컬 검증 완료 / pre-backup·secret 준비 완료 / hosted migration v77·v78 실패로 STOP**. 실제 Google/browser 검증 및 v4 백업은 미실시. Phase 9D 미시작. docs/ACCOUNT_CREDIT_DESIGN.md
- Galactic Racing: **설계 완료 / 구현 전**, docs/RACING_DESIGN.md
- Notification: Web Push 최초 활성화 +1 CR만 현재 Credit 규칙에 포함; delivery/pass 정책은 별도 구현 전
- Site: Final Launch 준비를 위해 owner-only/private 상태

## 이 문서의 유지 방법

앞으로 큰 Phase 또는 중요한 운영 사고가 끝날 때 다음 항목을 추가한다.

1. 당시 상황
2. 문제
3. 처음 고려한 방법
4. 발견한 결함/제약
5. 최종 결정과 이유
6. 실제 구현
7. 검증
8. 보류한 것
9. 다음 Phase에 미친 영향

Commit message는 “무엇이 변했는가”를 남기고, 이 연대기는 “왜 그렇게 변했는가”를 남긴다.


## 2026-10-15 — v79 migration success; Google callback diagnosis

The single CASE-free controlled retry succeeded. Immediate v4 validate/plan and exact old-row preservation passed. Guest first visit/reload showed 3 CR. Real Google acceptance then exposed a callback failure within a fresh OAuth lifetime; fixed-stage, secret-free diagnostics and regression coverage were added canonically rather than guessing at Production-only changes. Phase 9C.2 remains incomplete; Phase 9D is unstarted. See [operational evidence](devlog/2026-10-15-private-account-acceptance.md#v79-controlled-retry-and-real-google-acceptance--2026-10-15).


### Google OAuth runtime compatibility correction

v80 diagnostics narrowed failure to provider_exchange. Real local Miniflare/workerd then reproduced TypeError for redirect:error, which the injected-fetch protocol mocks had missed. The canonical fix uses redirect:manual with explicit 3xx rejection, preserving the no-redirect credential boundary. A real Worker-fetch/RS256 regression now covers success, token/JWKS redirect rejection and fixed provider errors. Applied migration 0016 and its invariants remain unchanged.
## 2026-10-16 — Phase 9D-D.2 browser QA runner preparation

Manual GitHub Actions Chromium QA now has an isolated local D1 and synthetic API fixtures. Browser acceptance remains pending an actual workflow execution and reviewed artifacts; no Production or public AI change. [Detailed recovery record](devlog/2026-10-16-assistant-browser-qa.md).

- 2026-10-18: [E.3.2-R1 same-campaign diagnostic transition](devlog/2026-10-18-evaluation-revision-transition.md) — read-only PC preflight, append-only grant, one P07 reservation within original budget/expiry; local mock evidence only, no live/Production action.
- 2026-10-18: [R1 local receipt-clock regression](devlog/2026-10-18-evaluation-clock-stability.md) — controlled wall-jump reproduction, monotonic synthetic evaluation time and safe preparation diagnostics; PC cause remains unconfirmed, no live calls or campaign edits.

- 2026-10-18: [AI MVP scope correction](devlog/2026-10-18-ai-mvp-scope.md) — Q&A 5 CR and concise video structure guide 7 CR; Full Draft removed from UI and rejected before admission, frozen evaluation/history preserved.

- [2026-10-18 — E.4 bounded MVP evaluation preparation](devlog/2026-10-18-mvp-evaluation-preparation.md)
