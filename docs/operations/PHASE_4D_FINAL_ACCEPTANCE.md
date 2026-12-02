# Phase 4-D · Core 최종 수용 검증

**관측일 2026-12-02 KST. 12/03 통합 QA에 앞서 동결 빌드의 격리 검증이 통과했다. 12/04 운영 배포 결정에는 Sites 증거가 더 필요하다.** 이 문서가 담긴 브랜치는 증빙 전용이다. 실제 승인 대상은 아래 PR #12의 커밋과 빌드다. PR #11은 Racing 전용 개발선이다.

## 후보의 신원

| 대조한 대상 | 읽기 전용 확인값 |
| --- | --- |
| 원격 재조회 | main `93646c066aaf8a33f1a7c062f8404dd7cd7b211e`, [#11](https://github.com/darkkyoung/Holocron/pull/11) `40c527deb5b3fd6e3eba0631bff7c51ecc2c2c15`, [#12](https://github.com/darkkyoung/Holocron/pull/12) **`98dd02a792f36c05902363660af5992bdbc438ad`**. 착수 시 후속 PR 없음. |
| 보관 빌드 | [CI 46790934411](https://github.com/darkkyoung/Holocron/actions/runs/46790934411) 성공. [아티팩트 15561267905](https://github.com/darkkyoung/Holocron/actions/runs/46790934411/artifacts/15561267905) 다운로드 후 ZIP 1,993,342바이트, 실제 SHA-256 `0179ddd85c6bc7bdf7b7584e16b8943d5adea4fd9673165a3d0cb2f27ba38611`이 GitHub digest와 일치. |
| 내부 빌드 | ZIP의 COMMIT = #12 HEAD. SHA256SUMS와 직접 계산한 core-dist.tar.gz SHA-256 **`f9ff1e29371bb1f7046f6d700d0d82192a6210c7d9ddbb97d099d40235863bb1`** 일치. tar의 일반 파일 325개. 이 tar를 풀어 재빌드 없이 실행했다. |
| 운영 기준 | Sites v97 배포 성공, 배포·현재 환경 revision 66, 앱 PUBLIC, Assistant OFF. Sites 소스 `cc68ffbaaf93c0edc89e888093f1b90faee0acfa`와 canonical `8c9caa20f6da2fa031612aea65fa0d4c6bd89793`의 전체 tree는 `e2cbfb110d07dfee324e65981145521fb53d103d`. |
| DB 입력 | 실제 tar의 .openai/drizzle 전체와 hosting.json을 소스와 바이트 비교했다. v97과 SQL 21개(0000~0020), journal, DB 바인딩 및 v10 exporter 소스 동일. journal 파일 SHA-256 `85cd6868529e4da072e3edb5607b3e2ee89eb32632cb507e64d56b50bc03d2ed`. 0021·0022 없음. |

## 운영 데이터와 백업

12/02 10:41:58 KST 백업 파일의 SHA-256 `738e26217291dacbf35b8264a12a90151ad91ea23bf33d4fa62274fdbc255b2c`를 재확인했다. 16개 데이터셋 3,208행의 격리 복원, FK·무결성·트리거 확인과 과거 검색 차감 보존 결과는 [4-C의 검증](https://github.com/darkkyoung/Holocron/blob/98dd02a792f36c05902363660af5992bdbc438ad/docs/operations/PHASE_4C_CORE_RC.md)을 재사용했다.

| 이번 운영 대조 | 결과 |
| --- | --- |
| 내보내기 대상 16개 중 15개 | 읽기 전용 페이지 전체에서 백업 열을 같은 순서로 정규화해 행별 SHA-256 집합(중복 포함)을 대조했다. 뉴스 278, 작품 49, 연결 80, 퀴즈 1·선택지 4·응답 41, 피드백 3, 집계 세션 1,886, 사용자 3·인증 연결 3·Credit 소유자 165, Wallet 165·Ledger 521, 정책 이력 1·월 비용 1. 전체 일치. |
| settings · PARTIAL | allowlist 7행 중 5행 값 일치. 공지 팝업과 공개 로드맵 문구는 한 행씩 다시 읽어도 플랫폼이 긴 값을 잘라 반환했다. 이 두 값의 현재 운영 바이트 동일성은 미확인이다. |
| 미결 거래 | admission 2건(완료 1·실패 1), search 1건(완료). started/refund_pending 0건. 완료 차감과 실패 거래의 원 차감·전액 환불을 원장에 연결해 확인했다. 이는 조회 시점의 관측이다. |

이 대조는 여러 페이지에 걸친 읽기다. 배포 직전에는 새 일관 백업과 최신 미결 거래·지갑·원장 기준선을 별도로 확보한다. 공개 증빙은 합계와 검증 결과로 한정했다.

## 정확한 빌드의 격리 통합 QA

| 판정 | 확인 경로 |
| --- | --- |
| PASS · Chromium 13/13 | 보관 tar의 Worker와 정적 자산을 로컬 Wrangler에 연결했다. 360·375·390·550·551·1024·1440px 뉴스 화면, 검색·카테고리·작품 필터·페이지 전환, Credit 표기·오류·키보드, 로그인 패널, 작품·퀴즈 화면을 검증했다. 브라우저 테스트의 Credit 응답은 fixture다. |
| PASS · 실제 패키지 API | 별도 workerd와 합성 D1에 서명된 합성 계정을 마련했다. 실제 Credit 방문, 퀴즈 조회·정답 투표·재투표·AI OFF 요청 후 잔액·지갑 버전·원장 전체 행 불변, 일반 계정의 관리자 백업 401, 관리자의 v10/0020 백업 200과 16개 데이터셋 검증이 통과했다. 외부 호출 0건. |
| PASS · 공개 경계 | 점검 모드에서 문서·RSC·API 차단, 허용 정적 자산 GET/HEAD, 관리자 인증, AI 무료·기존 유료 경로 503, Racing COMING SOON과 watch/Seek 404를 확인했다. 실제 Provider 호출 0건. |
| 범위 | TypeScript·Lint·Build 및 수집·Google 계정·Credit·백업 회귀는 같은 SHA의 4-C CI 증거다. 이번 브라우저는 Linux Chromium 158.0.8127.0이며 13건을 14.8초에 실행했다. 실제 휴대폰·외부 Google 로그인·후보의 hosted ASSETS/CDN·운영 Cron은 미검증이다. |

재현 시 #12 HEAD의 깨끗한 체크아웃에 frozen lockfile로 의존성을 설치한다. ZIP digest → COMMIT → 내부 SHA256SUMS를 확인하고 tar를 dist/에 푼다. 빌드 명령 없이 다음을 실행한다. 개인 백업·운영 Secret은 입력하지 않는다.

1. `node scripts/test-core-release-inputs.mjs`, `diff -qr drizzle dist/.openai/drizzle`, `cmp .openai/hosting.json dist/.openai/hosting.json`.
2. [후보 CI의 로컬 D1 설정](https://github.com/darkkyoung/Holocron/blob/98dd02a792f36c05902363660af5992bdbc438ad/.github/workflows/core-release-4c.yml#L52-L65)을 사용한다. 보관된 dist/.openai/drizzle의 SQL 21개와 `node browser-qa/seed-mobile-news.mjs` 출력으로 **로컬** D1만 초기화한다. `pnpm exec playwright test --config browser-qa/core-release.config.mjs`를 실행한다.
3. `pnpm test:site-visibility-built`, `node --import ./scripts/sites-env.mjs scripts/test-assistant-network-observation.mjs --built-worker`. 증빙 브랜치의 [합성 계정·퀴즈·백업 검증](../../scripts/test-core-4d-packaged.mjs)을 후보의 scripts/에 복사해 `node --import ./scripts/sites-env.mjs scripts/test-core-4d-packaged.mjs`로 실행한다.

## Sites 지원 요청안 · 미발송

공식 D1 overview는 DB 바인딩과 사용자 테이블 21개를 반환했다. 행 조회는 overview가 반환한 테이블로 제한된다. 설치 journal, sqlite_schema 원본, 후보별 migration 사전 계획을 반환하는 공식 도구가 없었다. 확인 가능한 기존 감사 기록에도 이를 제공한 지원 회신은 없었다. 격리 SQLite에 후보 SQL을 적용한 참고치는 테이블 21·명시 인덱스 29·트리거 20이다. 운영 DDL의 근거로 사용하지 않는다.

소유자는 [OpenAI Help Center 지원 채널](https://help.openai.com/en/articles/6614161-how-can-i-contact-support)에서 다음 문안을 사용할 수 있다.

> holocron.kr의 Sites v97, 환경 revision 66, Production D1 바인딩 DB에 대해 읽기 전용 배포 사전 확인을 요청합니다. 후보는 PR #12 SHA 98dd02a792f36c05902363660af5992bdbc438ad, 아티팩트 15561267905, 내부 패키지 SHA-256 f9ff1e29371bb1f7046f6d700d0d82192a6210c7d9ddbb97d099d40235863bb1입니다. (1) 해당 DB에 실제 설치된 migration 순서·이름·플랫폼 식별자/해시, (2) 사용자 스키마 전체의 CREATE TABLE/INDEX/TRIGGER 정의와 FK·CHECK, (3) **이 패키지를 그 DB에 게시할 때** 적용될 migration 목록·개수 및 산출 시각을 제공해 주세요. 해시 체계가 다르면 비교 방법도 부탁드립니다. 지원되는 읽기 전용 사전 계획이 없으면 그 제한과 공식 대체 검증 절차를 알려 주세요. 게시·설정 변경·SQL 실행·DB 변경은 요청하지 않습니다. 회원 행·키·Secret은 필요하지 않습니다.

## 12/04 결정표

| 확인 조건 | 현재 | 담당·중단 기준 |
| --- | --- | --- |
| 승인 후보 SHA·ZIP·tar, 기능 QA | PASS | 릴리스 담당자가 위 세 값을 다시 대조한다. 한 값이라도 다르면 중단한다. |
| 실제 설치 journal, 전체 DDL | **BLOCKED** | Sites 소유자·지원팀의 운영 근거를 v97과 비교한다. 0021/0022 설치, 누락·변조·미확인이면 중단한다. |
| 정확한 후보의 pending migration 0 | **BLOCKED** | 플랫폼에서 대상 바인딩·후보·시각이 특정된 결과를 받아야 한다. 대기 작업이나 결과 부재 시 게시하지 않는다. |
| 직전 데이터 기준선과 원복 가능성 | **배포 직전 필요** | 일관 백업의 검증·보관, 미결 거래, 원장 연속성과 잔액, 가시성·환경, 재게시 가능한 v97을 확인한다. 원본과 다른 잔액·미해소 의무·백업 실패 시 중단한다. |
| 실행 승인 | **미승인** | 12/04 결정권자가 대상 SHA·내부 패키지 해시·작업 창·담당자·원복 조건을 명시해야 한다. |

**현재 선택은 #12 배포 보류와 v97 유지다.** 보류하면 검증된 후보 바이트와 QA 결과를 그대로 보존하며, v97은 현재 사용자가 접근하는 기존 서비스를 계속 제공한다. 이 경우 #12의 무료 AI 정책·관리자 제재·정적 자산 수정은 운영에 반영되지 않는다. 필수 근거와 명시 승인이 모두 모이면 그때 정확한 #12 패키지를 게시 대상으로 검토한다. main 병합이나 재빌드로 후보가 바뀌면 새 검증이 필요하다.

**승인 후 순서** — 배포 직전 일관 백업·미결 거래·회원/계정/Wallet/Ledger 기준선 고정 → 후보·DB·환경·pending 0 재대조 → 승인된 작업 창에서 같은 바이트를 게시 → 배포 이벤트·버전·환경 확인 → hosted JS/CSS·뉴스 검색·작품·퀴즈·권한·AI OFF·Racing COMING SOON 점검 → 사후 일관 백업 및 원장·잔액·계정 대조. 정상 이용자 보상·신규 거래는 사유와 함께 분리한다. 앱만 실패하고 DB 무변경이 확인되면 담당자가 승인된 v97 Worker와 환경 66으로 원복한 뒤 재대조한다. 예기치 않은 DDL·원장 손상 징후면 후속 쓰기를 통제하고 증거를 보존해 DB 사고 절차로 전환한다. Worker 원복만으로 DB 복구를 선언하지 않는다.

AI Provider 계약·비용·이용 제재 데이터 복원·공개 승인과 Racing Private Alpha → Beta → 정규 시즌의 인프라·키·실기기 검증은 각각 별도 출시 게이트다.
