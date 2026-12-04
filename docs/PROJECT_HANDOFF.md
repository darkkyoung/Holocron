# HOLOCRON 프로젝트 인계

## 2026-12-04 · Phase 6-H.4 통합 운영 게시

운영은 Sites v105 / 환경 revision 66이다. PR #30을 기존 12/03 v1 pack과 편성 revision 0으로 게시했다. 신규 v2는 로컬 합성 관람과 별도 운영 승인 대상으로 관리한다. [운영 근거·관람 절차](operations/PHASE_6H4_RELEASE.md) · [후보 PR #30](https://github.com/darkkyoung/Holocron/pull/30) · [후보 CI](https://github.com/darkkyoung/Holocron/actions/runs/47249068668)

## 2026-12-04 · Phase 6-H.3 관람 경험

운영 기준은 v104 / 환경 revision 66이다. 이 플레이어는 관리자 검토 후 별도 배포 승인이 필요한 후보다. 소유자의 실물 PC·모바일 입력과 가독성 검토가 남았다. [관람 절차·비교 화면·검증](operations/PHASE_6H3_PLAYER.md) · [Draft PR #30](https://github.com/darkkyoung/Holocron/pull/30) · [구현 75ae025](https://github.com/darkkyoung/Holocron/commit/75ae025e6769e1a9d37f15a7e5af88ff0092f2fe) · [최종 HEAD 검사](https://github.com/darkkyoung/Holocron/pull/30/checks)

## 2026-12-03 · Phase 6-H.2 단계별 방송 연출

현재 운영 v104 / 환경 revision 66. 이 후보의 기존 pack은 공개 필드만으로 재생하며 신규 v2 pack은 완료된 시도와 공개 감독 cue를 포함한다. 다음 관람 검토 대상은 실기기 성능과 연출 가독성이다. [기능·화면·검증](operations/PHASE_6H2_PRESENTATION.md) · [Draft PR #29](https://github.com/darkkyoung/Holocron/pull/29) · [구현 405c73f](https://github.com/darkkyoung/Holocron/commit/405c73fd2eb65d319829acfad6179c366e0fd09f) · [최종 HEAD 검사](https://github.com/darkkyoung/Holocron/pull/29/checks)

## 2026-12-03 · Phase 6-H.1 방송 HUD 복원 후보

운영은 Sites v104 / 환경 revision 66, 방송 코드는 PR #26이다. 이 후보는 관리자 관람 화면에만 적용한다. QA 재현에는 합성 pack을 사용하며 운영 일정과 봉인 기록을 유지한다. [기능별 대조와 검증](operations/PHASE_6H1_HUD.md) · [기존 아키텍처 결정](architecture/adr/0001-client-side-racing-premiere.md)

구현 커밋 [13b2186](https://github.com/darkkyoung/Holocron/commit/13b2186a9d1e47fc6988c3bfa91a5fe17b79a1e7) · [Draft PR #28](https://github.com/darkkyoung/Holocron/pull/28) · [최종 HEAD와 검사 상태](https://github.com/darkkyoung/Holocron/pull/28/checks). 격리 Chromium에서 관리자 전체 방송·Replay와 일반 사용자 차단을 검증했다. 소유자 PC·모바일에서 HUD 가독성과 예선 프레임 간격을 확인하는 것이 다음 검토 항목이다.

## 2026-12-03 · Phase 6-G.2 관리자 Premiere v104

운영 v104 / 환경 revision 66으로 PR #26을 방송 시작 전에 게시했다. 12/03 봉인 pack과 편성 revision 0을 확인했다. 운영 관리자의 예선 시험에서 구간 재생·WebGL·재접속·성능 진단 복사를 확인했다. 실물 GPU·모바일과 정규 방송 전체 동선은 다음 확인 대상이다. [v104 운영 기록](operations/PHASE_6G2_PREMIERE_RELEASE.md) · [ADR 0001](architecture/adr/0001-client-side-racing-premiere.md) · [포트폴리오 사례 연구](case-studies/racing-premiere.md)

## 2026-12-03 · Phase 6-G.1 브라우저 Premiere 후보

운영은 Sites v103 / 환경 revision 66이다. 12/03 편성 revision 0의 공개 시각은 예선 20:00, 프리쇼 20:58, 본경기 21:00 KST다. PR #25 게시를 보류하고, 검증 HEAD `294dd0ed8090a92279c4f9f3dbfafd78964f4f69`에서 관리자 수동 Premiere 구간 재생 후보를 분기했다. 다음 판단에는 소유자 PC·모바일의 예선 주행 비교와 전송량 검토가 필요하다. [설계·관람 방법·검증 기록](operations/PHASE_6G1_CLIENT_PREMIERE.md) · [Draft PR #26 및 후보 SHA](https://github.com/darkkyoung/Holocron/pull/26/commits) · [후보 CI](https://github.com/darkkyoung/Holocron/pull/26/checks)

## 2026-12-02 · Phase 6-G 운영 v103 및 성능 후보

운영 v103에서 PR #24의 시험 종료 컨트롤을 검증했다. 12/03 봉인 pack·편성 revision 0을 보존했다. 다음 검토 대상은 별도 성능 후보의 실기기 예선 A/B와 공개 권한이다. [배포·측정·실기기 확인법](operations/PHASE_6G_PERFORMANCE.md) · [원인 분석](operations/PHASE_6G_RENDER_PATHS.md) · [성능 Draft PR #25](https://github.com/darkkyoung/Holocron/pull/25) · [최종 HEAD 검사](https://github.com/darkkyoung/Holocron/pull/25/checks) · [운영 후보 CI](https://github.com/darkkyoung/Holocron/actions/runs/46855260825)

## 2026-12-02 · Phase 6-F 운영 v102

운영은 Sites v102 / 환경 revision 66이다. PR #23의 관리자 편성 및 즉시 시험 재생을 1회 게시했다. 12/03 봉인 경기와 20:00·20:58·21:00 KST 편성(revision 0)을 보존했다. 운영에서 다섯 구간, 비로그인 차단 및 백업 대조를 완료했다. 시험 종료 뒤 남는 일시정지 버튼의 수정 후보는 별도 승인 대상이다. [운영 게시·측정 및 관리자 관람 절차](operations/PHASE_6F_RACING_BROADCAST_QA.md) · [운영 후보 CI](https://github.com/darkkyoung/Holocron/actions/runs/46850785322) · [수정 후보 Draft PR #24](https://github.com/darkkyoung/Holocron/pull/24) · [후보 HEAD 검사](https://github.com/darkkyoung/Holocron/pull/24/checks)

## 2026-12-02 · 관리자 Racing 편성 및 운영 v101

현재 운영은 Sites v101 / 환경 revision 66, PR #22 `72f05c5423a3b622d976c3b1e7231b418c855696`이다. 12/03 편성은 예선 20:00, 프리쇼 20:58, 본경기 21:00 KST다. 일반 관람자는 COMING SOON이다. 새 후보는 관리자 편성·단계별 시험 재생·편성 백업을 격리 검증했다. 운영 게시에는 별도 승인이 필요하다. 다음 관측은 실제 PC·모바일의 12/03 방송이다. [운영 게시 증거](operations/PHASE_6D_MANUAL_ALPHA_RELEASE.md) · [후보 사용법 및 QA](operations/PHASE_6E_RACING_CONTROL.md) · [Draft PR #23](https://github.com/darkkyoung/Holocron/pull/23) · [최종 HEAD의 검사](https://github.com/darkkyoung/Holocron/pull/23/checks)

계층형 아카이브와 성능 최적화 방향은 [로드맵](ROADMAP.md)에 기록했다.

## Phase 6-C · 간소화 Premiere 후보

운영은 Sites v100 / 환경 revision 66이다. 12/03 관리자 합성 경기 1건을 사전 봉인했다. 로컬 생성 + Sites 서버 시각 방송으로 분리한 후보이며 변경된 방식의 운영 게시 1회는 별도 승인 대상이다. [봉인·실행·검증 및 승인 범위](operations/PHASE_6C_MANUAL_PREMIERE.md) · [Draft PR #22](https://github.com/darkkyoung/Holocron/pull/22) · [최종 HEAD와 CI](https://github.com/darkkyoung/Holocron/pull/22/checks)

## Phase 6-B · Hosted Private Alpha 게시 보류

운영 v100 / 환경 revision 66을 재확인했다. [PR #20](https://github.com/darkkyoung/Holocron/pull/20)의 격리 CI 46821891983은 성공했다. 소유자가 승인한 Alpha 게시 1회는 미사용이다. 실제 계정에서 전용 DB·사설 역할·1분 실행 경로를 입증하지 못했고, Cloudflare 계정은 미연결이다. 다음 결정은 무과금 기존 백엔드 지정 또는 외부 계정 연결이다. [직접 관측·측정·재개 절차](operations/PHASE_6B_HOSTED_ALPHA.md)

[Draft PR #21](https://github.com/darkkyoung/Holocron/pull/21) · [감사 커밋 115457e의 CI 46825885138](https://github.com/darkkyoung/Holocron/actions/runs/46825885138) · [최종 HEAD와 검사](https://github.com/darkkyoung/Holocron/pull/21/checks)

## 2026-12-02 · Phase 6-A 운영 및 Racing Alpha 인계

운영은 **Sites v100 / 환경 revision 66**이다. [PR #19](https://github.com/darkkyoung/Holocron/pull/19) `079b362ea93fd3f47cbad7d2d6dacfc8f4602201`을 14:57 KST에 게시했다. [정확한 CI](https://github.com/darkkyoung/Holocron/actions/runs/46818792954)와 [게시 전후 백업·서비스 검증](operations/PHASE_6A_RUNTIME_RELEASE.md)을 확인한다. 현재 인스턴스 한정 24시간 관리자 오류 로그를 제공하며 운영 설치 Journal·DDL·pending migration은 기존 위험 수용 범위다.

[Draft PR #20](https://github.com/darkkyoung/Holocron/pull/20)은 #19 본체 위에 PR #11의 Racing 구현을 선별 통합한 격리 후보다. 권한이 있는 관리자는 7경기 편성과 10랩 Premiere를 확인할 수 있다. 실제 운영 Racing은 COMING SOON이다. 다음 승인 대상은 전용 D1·비공개 R2, reader·생성기·서명 공급원 및 키 복구, 스케줄과 비용 상한이다. 실제 GPU·모바일 및 hosted 방송 검증과 공개 Beta 결정은 남아 있다. [실행·화면 및 QA](operations/PHASE_6A_RACING_QA.md) · [최소 운영 승인안](operations/PHASE_6A_RACING_OPERATIONS.md) · [후보 HEAD와 CI](https://github.com/darkkyoung/Holocron/pull/20/checks)

## 2026-12-02 · Phase 5-B 진단 운영 v99 및 오류 기록 개발

운영은 **Sites v99 / 환경 revision 66**이다. [PR #17](https://github.com/darkkyoung/Holocron/pull/17) `327d98994bf02f364f20e93920ec2832df403cb7`을 14:32 KST에 1회 게시했다. 운영 진단은 정상 9·뉴스 주의 1·호스팅 UNKNOWN 1, 익명 접근 차단과 JSON 다운로드를 확인했다. 기존 지갑 176개·원장 556건이 그대로 보존됐다. Star Wars News Net·Forbes 경고 및 운영 클립보드 권한 제한이 남아 있다. 사이트 전체 영속 로그는 제공되지 않으며, 자동 오류 관측·관리자 조회와 수동 복사 대안은 별도 개발 후보이다. 운영 Journal·DDL·pending은 기존 위험 수용 범위다. [운영 증거와 오류 기록 검증](operations/PHASE_5B_RUNTIME_LOGGING.md)

## 2026-12-02 · 장기 제품 아이디어 인계

Galactic Stock Exchange는 Credit으로 팀의 가상 주식을 발행·보유·거래하고 시각적 성장을 지원하는 장기 구상이다. Minecraft와 Roblox 계정·경제 연동도 탐색 단계다. 본체와 Racing 첫 Alpha·Beta에서는 기존 Credit 원장과 보상 정책을 유지한다. 시장 구현과 외부 게임 연동은 추후 별도 승인 대상이다. [장기 경제 구상](racing/GALACTIC_STOCK_EXCHANGE_VISION.md) · [소유자 구상 PR #18](https://github.com/darkkyoung/Holocron/pull/18)

## 2026-12-02 · Phase 5-A 관리자 진단 개발

운영 v98 게시와 기준선 검증을 마친 뒤 별도 브랜치에서 관리자 수동 페이지·API를 구현했다. 기존 수집 상태와 인증 모듈을 재사용하고 v10 스키마 및 Credit 정합성을 읽기 전용으로 검사한다. 보고서에는 고정 코드와 관측 가능한 근거만 들어간다. 복사·JSON 내보내기 및 합성 장애 검증을 완료했다. Production 추가 배포는 별도 승인 대상이다. [진단 설계·검증](operations/PHASE_5A_SYSTEM_DIAGNOSTICS.md) · [본체 운영 기록](operations/PHASE_5A_CONTROLLED_RELEASE.md)

## 2026-12-02 · Phase 5-A 본체 v98 운영 게시

PR #12 `98dd02a792f36c05902363660af5992bdbc438ad`를 Sites v98로 정상 게시했다. 운영은 환경 revision 66이며, 이번 승인에 따른 게시 시도는 1/1회다. 소유자는 공식 packager가 manifest 끝에 추가한 LF를 허용했다. 운영 설치 Journal·전체 DDL·pending migration은 위험 수용 상태인 UNKNOWN이다.

사후 백업에서 기존 16개 데이터셋의 기준선을 대조했다. 계정·퀴즈와 기존 원장 522건을 보존했고 증가한 원장 34건은 방문·출석 보상으로 지갑 변화와 일치했다. AI 도우미 OFF와 Racing COMING SOON을 운영 화면에서 확인했다. 다음 구현은 별도 브랜치의 관리자 읽기 전용 시스템 진단이다. [배포 이벤트·백업·운영 QA](operations/PHASE_5A_CONTROLLED_RELEASE.md) · [출시 감사 PR](https://github.com/darkkyoung/Holocron/pull/16)

## 2026-12-02 · Phase 5-A 운영 배포 전 인계

소유자는 운영 설치 Journal·전체 DDL·후보별 pending migration의 미확인 위험을 수용했다. 세 항목은 **UNKNOWN**이다. 직전 백업과 데이터 검증을 통과하면 기존 운영 Sites에 [동결된 PR #12](https://github.com/darkkyoung/Holocron/pull/12) `98dd02a792f36c05902363660af5992bdbc438ad`의 정상 게시 1회를 승인했다. 4-D.3과 추가 Sites 리허설은 종료하고 Cloudflare 이전은 보류한다. 아래 4-D 계열의 보류 권고는 당시의 판단이다.

13:37 KST 운영 백업은 v10, 16개 데이터셋 3,211행(지갑 165개, 원장 522건)으로 validate/plan·격리 복원·미결 거래 대조를 통과했다. Sites 소스 동기화 후 공식 packager가 manifest 끝에 LF 1바이트를 추가해 배포 입력 바이트 일치 검사에서 중단했다. 나머지 324개 파일과 manifest 필드·값은 모두 같다. 새 버전 저장 0회, 게시 0/1회, 운영은 v97·환경 revision 66이다. 원복은 필요하지 않았다. 본체 안정 확인 후 착수할 관리자 진단 개발은 대기 중이다. [상세 대조와 재개 조건](operations/PHASE_5A_CONTROLLED_RELEASE.md) · [감사 Draft PR](https://github.com/darkkyoung/Holocron/pull/16) · [동결 후보 CI](https://github.com/darkkyoung/Holocron/actions/runs/46790934411)

## 2026-12-02 · Phase 4-D.2 독립 Sites 리허설

새 소유자 전용 비공개 프로젝트 1개에 v97을 버전 1로 저장했다. 공식 D1 조회는 저장 전·후 모두 바인딩 0개, 생략 0개였다. 운영과의 비공유를 입증할 수 없어 첫 게시 전 중단했다(0/3회). 원본 #12의 324개 파일과 manifest의 다른 필드가 신규 대상용 패키지에서 일치했다. 기존 테스트 사이트를 재사용하며 운영 v97 유지 권고다. [4-D.2 결과와 재개 조건](operations/PHASE_4D2_HOSTED_REHEARSAL.md) · [감사 PR](https://github.com/darkkyoung/Holocron/pull/15) · [감사 Checks](https://github.com/darkkyoung/Holocron/pull/15/checks) · [동결 후보 CI](https://github.com/darkkyoung/Holocron/actions/runs/46790934411)

## 2026-12-02 · Phase 4-D.1 · 운영 배포 재검토

12/04 판단 대상은 [#12](https://github.com/darkkyoung/Holocron/pull/12) `98dd02a792f36c05902363660af5992bdbc438ad`다. 운영 v90~v97에서 동일 0020 입력으로 8회 재게시 성공, 그 구간의 기존 Ledger 431건 전체 보존을 확인했다. v77·v78에는 0016 도입 중 SQLite 실패가 있었다. 누락·부분 적용 모형 7개와 합성 D1에서 v97 → #12 → v97 Worker 교체를 실행했다. 현재 운영의 설치 journal·전체 DDL·후보 pending 0은 여전히 미확인이다. v97 유지 권고. 다음 승인 대상은 새 소유자 전용 사이트와 전용 D1의 리허설이다. [감사 PR](https://github.com/darkkyoung/Holocron/pull/14) · [감사 Checks](https://github.com/darkkyoung/Holocron/pull/14/checks) · [상세 보고서·승인 요청안](operations/PHASE_4D1_ALTERNATIVE_VERIFICATION.md) · [배포 이력 97건](operations/PHASE_4D1_SITES_HISTORY.csv) · [후보 CI](https://github.com/darkkyoung/Holocron/actions/runs/46790934411)

## 2026-12-02 · Phase 4-D / 12월 3~4일 결정 자료

승인 검토 대상은 [#12 최종 `98dd02a792f36c05902363660af5992bdbc438ad`](https://github.com/darkkyoung/Holocron/pull/12)와 [보관 빌드 15561267905](https://github.com/darkkyoung/Holocron/actions/runs/46790934411/artifacts/15561267905)다. ZIP과 내부 체크섬을 직접 대조하고 같은 바이트에서 Chromium 13건·합성 계정·퀴즈·Credit·관리자 v10 백업을 확인했다. 운영 Wallet 165개·Ledger 521건은 12/02 백업과 일치했고 조회 시점 미결 상태는 0건이다. 실제 설치 Journal·전체 DDL·후보별 pending 0은 BLOCKED다. 운영은 v97 유지, 후보 배포는 보류한다. [최종 증거·지원 요청안·결정표](operations/PHASE_4D_FINAL_ACCEPTANCE.md) · [후보 CI](https://github.com/darkkyoung/Holocron/actions/runs/46790934411)

## 2026-12-02 KST · Core 출시 후보

운영 v97 소스와 tree가 동일한 canonical `8c9caa20f6da2fa031612aea65fa0d4c6bd89793`에서 본체 후보를 분리했다. AI OFF, 앱 PUBLIC, Racing COMING SOON이다. 12/02 제공 백업 16개 데이터셋 3,208행 격리 복원 및 운영 Wallet 165개·Ledger 521건의 전체 행 비교가 통과했다. 설치 Journal·DDL·pending 0과 담당자의 승인 전까지 운영 배포는 BLOCKED다. [4-C 후보·검증 및 배포 순서](operations/PHASE_4C_CORE_RC.md) · [Draft PR과 HEAD](https://github.com/darkkyoung/Holocron/pull/12) · [최종 CI](https://github.com/darkkyoung/Holocron/pull/12/checks) · [구현 15e8497](https://github.com/darkkyoung/Holocron/commit/15e8497b8ab5988a8722a474b462bddd60b8c586) · [최초 CI · 개발선 버전을 기대한 테스트 수정 전](https://github.com/darkkyoung/Holocron/actions/runs/46789909522)

격리 Worker에서 정적 JS·CSS 404를 재현해 기존 허용 경로의 GET/HEAD에 ASSETS를 연결했다. 뉴스 화면의 Credit 초기화와 검색 상호작용을 포함해 13개 Chromium 시나리오가 통과했다. [앱 구현 982a3be](https://github.com/darkkyoung/Holocron/commit/982a3be0a647d96ceb0b5f5629b09c4e7ccbb5a1) · [해당 구현 CI](https://github.com/darkkyoung/Holocron/actions/runs/46790805058) · [후보 빌드 및 최종 CI](https://github.com/darkkyoung/Holocron/pull/12/checks)

## 2026-12-01 · Phase 4-B 개발선의 인계 기록

 새 채팅에서는 이 문서 → [개발일지](DEVLOG.md) → 아래 최신 PR의 HEAD와 Checks 순으로 확인한다. 날짜가 오래된 문서의 ‘현재’와 ‘출시 완료’는 그 문서가 작성된 시점의 상태를 뜻한다.

## 제품과 운영 상태

| 영역 | 확정 정책 및 구현 | 공개 전 남은 결정 |
| --- | --- | --- |
| HOLOCRON 본체 | 스타워즈 뉴스를 수집·분류하고 관련 보도를 묶어 보여주는 뉴스 아카이브가 메인이다. 작품·퀴즈·계정·Credit 획득을 유지한다. | 12/03 통합 QA, 12/04 담당자 GO/NO-GO, 12/07 목표. 본체 후보를 별도 검증한다. |
| AI | 일반 채팅·뉴스 Q&A·재생성 무료. 비회원 3회/KST 일, 회원 개인 일일 상한 없음. 뉴스 검색은 별도 무료. 관리자 회원별 조회·기간 정지·해제·이력. 기존 정지·속도·동시성·월 비용 보호 유지. | 실제 Provider·공개 OFF. 이용 허가·비용·복원 및 실환경 검증 필요. 플래너 비공개. |
| Credit | 잔액·원장·미결 거래·과거 환불 보존. 신규 소비처는 향후 Racing 전용이다. | 예측·후원·정산은 후속. 지금은 배팅·차감 없음. |
| Racing | 본체와 별도 출시. v0.14, 8명, 기본 10랩. 관리자 전용 Private Alpha에서 사전 봉인한 기록을 20:00 예선, 20:58 프리쇼, 21:00 본경기(KST)에 재생한다. | 일반 관람은 COMING SOON. 격리 웹 QA → 승인된 스테이징 Alpha → 공개 Beta → 정규 시즌 순서다. |

원격 main 확인값은 `93646c066aaf8a33f1a7c062f8404dd7cd7b211e`이다. 아래 PR은 main 위에 순차로 쌓인 별도 개발선이다. 체크 통과는 그 SHA에서 해당 테스트가 실행됐다는 뜻이다. 운영 적용 여부는 배포 기록에서 별도로 확인한다.

## 개발 이력과 검증 위치

뉴스 수집·편집·공개 아카이브, 작품 연동과 퀴즈, 계정·보상·원장·백업 기반의 과거 결정은 [기존 개발일지](DEVLOG.md), [계정·Credit 설계](ACCOUNT_CREDIT_DESIGN.md), [백업·복원](BACKUP_RESTORE.md)에 있다. 프로토타입의 룰·시뮬레이터·3D 카메라·HUD·궁극기는 [Racing 설계](https://github.com/darkkyoung/Holocron/blob/40c527deb5b3fd6e3eba0631bff7c51ecc2c2c15/docs/RACING_DESIGN.md)와 [v0.14 측정](https://github.com/darkkyoung/Holocron/blob/40c527deb5b3fd6e3eba0631bff7c51ecc2c2c15/docs/racing/9R_V014_MEASURED_QA.md)에 있다.

| 단계 | 검증 HEAD | 변경과 상세 근거 | PR / CI |
| --- | --- | --- | --- |
| 3-A | `aa25e02b8055302bab3a39461e4967ca87784679` | [격리 시즌·봉인·엔진·불변 기록](https://github.com/darkkyoung/Holocron/blob/40c527deb5b3fd6e3eba0631bff7c51ecc2c2c15/docs/racing/9R_PHASE3A_QA.md) | [#4](https://github.com/darkkyoung/Holocron/pull/4) · [성공](https://github.com/darkkyoung/Holocron/actions/runs/44445182819) |
| 3-B | `c761cc1cf7a02f32500e0548c7acadaa1a724087` | [관리자 역할·주간/미니 시즌](https://github.com/darkkyoung/Holocron/blob/40c527deb5b3fd6e3eba0631bff7c51ecc2c2c15/docs/racing/9R_PHASE3B_ADMIN.md) | [#5](https://github.com/darkkyoung/Holocron/pull/5) · [성공](https://github.com/darkkyoung/Holocron/actions/runs/44452421685) |
| 3-C | `edd322ab91a9f0e2ad24ba469b85fd2c107129dd` | [사설 runner/reader·시각별 방송 데이터](https://github.com/darkkyoung/Holocron/blob/40c527deb5b3fd6e3eba0631bff7c51ecc2c2c15/docs/racing/9R_PHASE3C_QA.md) | [#6](https://github.com/darkkyoung/Holocron/pull/6) · [성공](https://github.com/darkkyoung/Holocron/actions/runs/44523362096) |
| 3-D | `c94ad47abeb772f1549ae4cbe8ea28e94fe2f5cc` | [WebGL·HUD·수동/자동 카메라](https://github.com/darkkyoung/Holocron/blob/40c527deb5b3fd6e3eba0631bff7c51ecc2c2c15/docs/racing/9R_PHASE3D_LIVE_WEBGL.md) | [#7](https://github.com/darkkyoung/Holocron/pull/7) · [성공](https://github.com/darkkyoung/Holocron/actions/runs/45010896235) |
| 3-E | `51697fddd632e161ddd494ec7fa2588c2231a002` | [운영 QA·105경기 수치 비교·실환경 차단 항목](https://github.com/darkkyoung/Holocron/blob/40c527deb5b3fd6e3eba0631bff7c51ecc2c2c15/docs/racing/9R_PHASE3E_OPERATIONAL_QA.md) | [#8](https://github.com/darkkyoung/Holocron/pull/8) · [성공](https://github.com/darkkyoung/Holocron/actions/runs/45015452906) |
| 3-F | `673305d12b88d457c171e177117f2abe87e43955` | [FINAL 시계와 다시보기 커서 분리·버전별 키 복원](https://github.com/darkkyoung/Holocron/blob/40c527deb5b3fd6e3eba0631bff7c51ecc2c2c15/docs/racing/9R_PHASE3F_HARDENING.md) | [#9](https://github.com/darkkyoung/Holocron/pull/9) · [성공](https://github.com/darkkyoung/Holocron/actions/runs/45017083522) |
| 4-A | `36a58763bbae925c0c9b2b135fe3d03ea4962d90` | [무료 AI·정지·운영 기준선 분석](operations/PHASE_4A_FREE_AI.md) | [#10](https://github.com/darkkyoung/Holocron/pull/10) · [성공](https://github.com/darkkyoung/Holocron/actions/runs/46579533986) |
| **4-B** | [`159f8709ea00f9f2d0578e5942074dea6d13d8d2`](https://github.com/darkkyoung/Holocron/commit/159f8709ea00f9f2d0578e5942074dea6d13d8d2) | [사전 생성형 Private Alpha·QA·출시 후보 분리](https://github.com/darkkyoung/Holocron/blob/40c527deb5b3fd6e3eba0631bff7c51ecc2c2c15/docs/racing/PHASE_4B_PREMIERE.md) | [Draft PR #11](https://github.com/darkkyoung/Holocron/pull/11) · [구현 CI](https://github.com/darkkyoung/Holocron/actions/runs/46582554245) · [최종 SHA별 CI](https://github.com/darkkyoung/Holocron/pull/11/checks) |

4-B의 변경 기준은 #10이다. #11의 최종 SHA와 실행 번호는 PR 본문에도 기록한다. 행을 추가할 때 이전 단계의 해시와 실행 링크를 보존한다.

## 운영 증거와 격리 증거의 경계

- 실제 운영에 대해 이전 조사에서 확인·보고한 기준은 Sites v97 / 환경 66, AI OFF 및 v10/0020 백업이다. 11/24 백업 검증 요약은 16개 데이터셋·3,087행, Wallet 155개, Ledger 489건이다. 이번 단계에서 운영 원본을 열거나 현재 journal을 입증하지 않았다.
- 소스의 exporter는 v12/0022를 선언한다. Sites는 대기 migration을 Worker보다 먼저 적용하는 배포 경로가 있다. 0020 또는 0021 운영 DB에 이 개발선 전체를 그대로 배포하면 DB 무변경을 보장할 수 없다. [배포 절차](DEPLOYMENT.md) · [버전별 판정](operations/PHASE_4A_FREE_AI.md)
- Racing 전용 D1/R2와 서명 기여값, 사설 reader는 격리 fixture에서 검증했다. 호스팅 구성은 본체 D1과 R2 미지정을 나타낸다. 독립 스테이징 자원·권한·실제 GPU/휴대폰·CDN·클라우드 Worker 성능은 미검증이다. 운영 키, 원본, 회원별 기록은 인계 문서에 저장하지 않는다.

## 다음 작업과 권한

1. **본체** — 실제 설치 journal·트리거·최신 전체 복원·미결 원장을 별도 감사에서 확인한다. 확인한 운영 소스에 뉴스 중심 변경만 얹은 후보를 비교한다. AI OFF, Racing COMING SOON을 유지한 후보로 12/03 QA를 진행한다.
2. **Racing** — 독립 스테이징, 사설 reader 경계, 복구 가능한 키와 서명 기여값 공급, 배포·롤백 담당자를 승인받은 뒤 Private Alpha를 리허설한다. 관리자 세션, KST 공개 경계, 미준비 경기, 실제 단말과 동시 관람을 검증한다. Beta·정규 시즌은 별도 결정이다.
3. **AI** — Provider 계약과 단가, 지출 상한, 관리자 정지·비용 예약 복원, 익명 edge 식별을 확인한다. [관리자가 조정할 항목과 고정 제품 정책](https://github.com/darkkyoung/Holocron/blob/40c527deb5b3fd6e3eba0631bff7c51ecc2c2c15/docs/racing/PHASE_4B_PREMIERE.md#ai-보호값) 참조.
4. **작업 권한** — 사용자가 지정한 범위의 격리 구현·합성 테스트·Draft PR만 수행한다. main/기존 PR 병합, Production·운영 D1/Migration·Wallet/Ledger·실제 Cron·Secret·환경 변경, 실제 AI 호출은 별도 명시 승인 전 금지한다. 출시 GO는 담당자가 결정한다.
