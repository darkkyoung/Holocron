# Phase 4-C · 뉴스 중심 Core 출시 후보

2026-12-02 KST. 이 후보의 승인 범위는 격리 구현·검증과 Draft PR이다. 12/03은 후보 QA, 12/04는 담당자의 배포 결정일이다.

## 후보를 만든 기준

Sites에서 holocron.kr의 현재 saved version 97, 해당 배포 성공, 배포 환경과 현재 환경 revision 66, Assistant 활성화 값 false를 읽었다. 앱의 현재 site_visibility_v1은 PUBLIC이다. 이전 문서의 MAINTENANCE는 과거 관측이다. v97 소스 cc68ffbaaf93c0edc89e888093f1b90faee0acfa를 읽기 전용으로 가져왔다. 전체 tree e2cbfb110d07dfee324e65981145521fb53d103d는 [canonical 8c9caa2](https://github.com/darkkyoung/Holocron/commit/8c9caa20f6da2fa031612aea65fa0d4c6bd89793)와 일치한다. Sites의 버전 메타데이터에 기록된 게시 아카이브 SHA-256은 b334b6770d3626da6a46ac0493145da5a7b025afbdc6b9ac95be65a358254c3b이다.

PR 비교 기준은 같은 커밋에 고정한 baseline/sites-v97-core이고 후보는 release/core-4c-v97이다. 최신 main 93646c066aaf8a33f1a7c062f8404dd7cd7b211e와 [#11 최종 40c527d](https://github.com/darkkyoung/Holocron/pull/11)는 별도 개발선이다. 조사 당시 #4~#11 HEAD CI가 모두 성공했고 후속 PR은 없었다. 전체 이력은 [인계](../PROJECT_HANDOFF.md)에 있다. **이 비교 PR을 main에 병합하는 방식으로는 동일한 배포 트리가 만들어지지 않는다.** 향후 승인 대상은 이 후보의 정확한 Git tree로 만든 패키지다.

| 영역 | 후보에 포함한 변경 |
| --- | --- |
| 본체 | v97 뉴스 수집·기사 및 작품 아카이브·검색/필터·퀴즈·Google 계정·관리자·보상과 백업. 뉴스 수집기의 기존 번역/분류 설정과 기존 예약 작업은 그대로 보존한다. QA 수집은 fixture로만 실행한다. |
| 무료 AI | #10의 무료 채팅·뉴스 Q&A·재생성·회원 제재와 #11의 공유 40회/일 제한 해제를 선별했다. 게스트는 KST 하루 3회, 회원은 일일 횟수 상한 없이 속도·동시성·월 비용 보호를 적용한다. 일반 뉴스 검색은 별도다. 신규 Assistant API의 Provider transport가 비어 있고 승인 상수도 OFF다. 기존 유료 API 직접 요청은 503이다. |
| Credit | 기존 잔액, 원장, 미결 정산/환불 코드, 보상과 비용 이력을 보존한다. 무료 AI admission은 별도 settings 키를 쓴다. 모의 테스트에서 운영과 동일한 0020 형식의 미결 유료 거래가 남은 상태에서 신규 무료 요청 전후 회계 테이블을 비교한다. |
| Racing | /racing은 관리자와 일반 사용자 모두 COMING SOON이다. watch/Seek/API·reader·WebGL·전용 D1/R2·예측 및 소비 코드는 포함하지 않는다. Private Alpha 구현과 검증은 #11에 보존했다. |

## 패키징된 모바일 경로

최초 격리 브라우저에서 뉴스 HTML은 200, 번들 CSS/JS는 404였으며 Credit 표시가 초기 상태에 머물렀다. v97의 worker-first 설정에는 정적 파일을 가져올 ASSETS 바인딩이 없었다. 후보는 같은 worker-first 순서를 보존하고 기존 공개 파일 목록의 GET/HEAD만 ASSETS에 위임한다. 문서, API, RSC는 기존 공개/점검 및 인증 검사를 거친다. D1 및 migration 입력은 그대로다. 실제 빌드·로컬 Wrangler·합성 D1을 사용한 Chromium 화면 13건(360~1440px)이 로컬에서 통과했다. CI는 PR HEAD를 직접 체크아웃하고 검증한 dist를 core-rc-<HEAD> 아티팩트에 보존한다. COMMIT과 SHA256SUMS를 대조해 12/03 QA에 같은 바이트를 사용한다. 실제 Sites의 v97 장애로 판정하지 않는다. 승인 시 배포 대상의 정적 바인딩과 첫 뉴스 상호작용도 확인한다.

## 12월 2일 운영 읽기와 복원 결과

| 증거 | 결과와 범위 |
| --- | --- |
| D1 개요 | DB 바인딩에 노출된 사용자 테이블 21개. 일반 테이블 읽기로는 내부 설치 Journal, sqlite_master의 전체 DDL, FK/CHECK·트리거·인덱스 정의 및 플랫폼의 pending 목록을 확인할 수 없다. 0020/21/22는 비슷한 사용자 테이블 이름을 사용한다. |
| 실제 백업 | 사용자 제공 2026-12-02 10:41:58 KST, SHA-256 738e26217291dacbf35b8264a12a90151ad91ea23bf33d4fa62274fdbc255b2c. v10, exporter 표기 0020, 16개 데이터셋 3,208행. validate와 dry-run plan 통과. |
| D1 ↔ 백업 | Wallet 165개, Ledger 521건. 읽기 전용 페이지를 끝까지 조회해 두 테이블 각각 모든 열을 정렬·해시 비교했고 모든 행이 백업과 일치했다. 조회 구간에 관측한 admissions 2건(completed 1, failed 1), searches 1건(completed). 검색 본문은 분석하지 않았다. 여러 페이지 읽기는 운영 DB의 단일 시점 트랜잭션을 보증하지 않는다. 배포 직전 재확인한다. |
| 11/24 ↔ 12/02 | 11/24 v10, 3,087행, Wallet 155개, Ledger 489건. 기존 Ledger 489건 수정·삭제 0, 신규 32건. 기존 Wallet 삭제 0, 변경 1, 신규 10. 기존 사용자 행 변경·삭제 0. |
| 실제 파일 격리 복원 | 네트워크 경로가 없는 Python SQLite 메모리 DB에서 v97의 원본 SQL로 기준 DDL을 구성했다. v10 검증 후 빈 최종 테이블에 복원하고 0 잔액에서 원장 순서대로 재생했다. 16개 데이터셋 모든 행·모든 백업 열, 최종 사용자 DDL(트리거 포함), FK, integrity_check 일치. 백업에서 제외되는 검색 원본 때문에 기존 검색 차감 4건은 검증된 이력으로 재생한 뒤 원본 search guard를 설치했다. 복원 직후 검색 원본 없는 차감 재삽입은 invalid_search_debit로 거부됐다. 운영 D1과 Cloudflare 재해복구 리허설은 별도다. |

재현 명령은 저장소 루트에서 실행한다. 개인 백업은 저장소와 CI 밖에 둔다.

```sh
pnpm install --frozen-lockfile
node scripts/test-core-release-inputs.mjs
node scripts/backup.mjs validate "$PRIVATE_BACKUP"
node scripts/backup.mjs plan "$PRIVATE_BACKUP"
python3 scripts/rehearse-core-backup.py "$PRIVATE_BACKUP"
node --import ./scripts/sites-env.mjs scripts/test-free-ai-phase4a.mjs
```

## 무변경 배포 조건과 분리된 게이트

Core의 drizzle 파일 21개(0000~0020)와 journal, db/schema, v10 exporter/validator, 호스팅 매니페스트·DB 바인딩·migration 복사 플러그인·lockfile·예약 수집 workflow가 v97과 동일하다. 빌드 플러그인은 전체 drizzle 디렉터리를 dist/.openai/drizzle에 복사한다. 로컬 배포용 빌드에서 원본과 산출물의 디렉터리 전체 및 hosting.json이 바이트 단위로 일치했다. CI에서도 먼저 기준 commit과 소스를 비교하고 빌드 후 diff -r 및 cmp로 대조한다. #11/main에는 0021과 0022가 있으며 assistant_admissions를 재작성하고 제약/트리거를 교체한다. Sites 배포 시 대기 migration이 Worker 게시보다 먼저 실행될 수 있다. 후보에는 이 두 입력이 없다. 운영의 기존 migration 파일을 삭제하거나 journal을 편집한 이력이 없다.

| 조건 | 판정 |
| --- | --- |
| 운영 journal 및 DDL이 v97/0020과 일치하고 플랫폼이 해당 빌드에 pending 0을 확인 | Core 입력에 신규 DDL 0. 운영 무변경 배포 승인 검토 가능. |
| 설치 상태 미확인, 누락·해시 불일치·pending 존재 또는 운영이 0021/0022 | **BLOCKED**. 뒤의 스키마에 v10 exporter를 올리거나 자동 다운그레이드하지 않는다. 실제 설치 버전에서 별도 후보·exporter를 검증한다. |
| AI 활성화 | Provider 이용·단가·월 상한, edge 식별·부하, v10 대상 외 ai4 제재·사용량·비용 예약의 별도 복원과 승인 필요. Assistant OFF 본체의 별도 게이트다. |
| Racing Alpha 이후 | 독립 인프라·키·엔트로피, 실 GPU·모바일·실제 CDN/Worker 성능과 공개 일정은 Racing 출시에서 확인한다. |

## 12/03 QA → 12/04 결정 → 승인 시 실행

1. **12/03 QA** — PR 최종 SHA와 CI에서 본체 단위 회귀, mobile-news 실제 Chromium 화면(360~1440px), 뉴스 검색·작품 필터·페이지 전환·계정/Credit 표시, 합성 수집·예약 인증·퀴즈, 관리자 권한, 패키징된 공개/점검 Worker의 차단을 확인한다. 무료 AI 모의 41건/일, 게스트 병렬 12건 중 3건, 제재/해제/만료, Wallet·Ledger·미결 거래 무변경이 기준이다. 외부 OAuth 공급자·실기기와 실제 예약 수집은 CI 범위 밖이다.
2. **12/04 승인 전** — 소유자/지원 채널에서 배포 대상 DB 바인딩과 설치 journal의 순서·이름·해시, v97 DDL의 트리거·인덱스·FK/CHECK, 후보에 대한 pending 0을 읽기 전용으로 확인한다. 현재 분기/HEAD, v97 원복용 버전과 환경, Assistant OFF, 앱 가시성, 승인자·중단 담당자를 기록한다. 호스팅 도구가 pending 정보를 주지 않으면 배포를 시험 삼아 시작하지 않는다.
3. **직전 기준선** — 새 일관 백업 원본·시각·SHA와 validate/plan, 독립 복원, 미결 admission/search/refund 및 월 비용을 확인한다. 사용자·인증 연결·지갑·원장·뉴스·작품·퀴즈를 집계한다. 마지막 검증 이후 이용자가 생겼다면 신규 행을 포함한 기준선을 다시 잡는다. 원장 수정·삭제, 불명 차이, 복원 실패, 미해소 유료 의무가 있으면 중단한다.
4. **승인된 배포** — 확인된 후보만 고정 SHA에서 다시 빌드하고 패키지 해시·DB 바인딩·migration 입력을 대조한다. 담당자가 승인한 작업 창에서 배포하고 버전/환경/이벤트를 기록한다. 예상 밖 migration, 다른 바인딩, 버전 드리프트, AI 활성화 또는 배포 오류가 보이면 후속 단계를 즉시 중단한다.
5. **직후 확인·롤백** — 승인된 범위에서 뉴스·작품·퀴즈·로그인·관리자 백업과 API 보호, AI OFF·Racing COMING SOON을 확인한다. 사후 백업과 원장/지갑/계정 행을 직전 기준선과 비교하고, 정상 방문 보상 등 정당한 신규 거래만 분리한다. DB 변화가 없고 앱만 실패하면 승인된 v97 Worker·환경으로 원복한 뒤 재대조한다. 예기치 않은 DDL·회원/원장 손상 징후면 요청을 통제하고 증거를 보존해 DB 사고 담당자에게 이관한다. Worker 롤백은 DB를 복구하지 않는다. 운영 restore·역 migration·수동 원장 보정은 별도 승인 작업이다.
