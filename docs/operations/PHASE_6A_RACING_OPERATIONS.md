# Phase 6-A · Racing Private Alpha 운영

## 관리자 경로

- `/racing`은 로그인한 관리자에게 관람 화면을 제공한다. 실시간 화면, 다시보기 및 직접 API는 서버에서 접근을 검사한다. 일반 방문자에게는 COMING SOON을 표시한다.
- 관리자 홈의 **레이싱 시즌 운영** 또는 `/admin/racing`에서 실제 Racing DB에 봉인된 최근 편성 140경기를 조회한다. 표에는 시즌·라운드, 상태, KST 준비·공개 시각과 예선·본경기별 생성 시도 횟수가 표시된다. 경기·프로필이 없으면 빈 상태를 표시한다. Seed, 미래 프레임, 결과와 아티팩트 주소는 이 목록에 들어가지 않는다.
- **관람**에는 기존 서명된 관리자 세션이 필요하다. **운영 API**에는 그 세션의 nonce 해시와 연결된 만료 전 Racing grant가 추가로 필요하다. 발급자는 운영자 신원 확인 후 격리 DB에서 해당 세션에 한해 역할을 부여한다. 권한 만료는 세션 만료 이내로 제한하고 재로그인하면 새 세션에 다시 발급한다. 운영 배포 시 발급·회수 담당자와 비공개 발급 경로가 필요하다. 세션 쿠키와 nonce 원문은 전달하거나 기록하지 않는다.
- `viewer`는 편성을 조회한다. `scheduler`는 시즌 봉인, 프로필 수정, 시각에 따른 상태 갱신을 수행한다. `incident`는 허용된 상태의 경기를 사유와 기대 revision으로 취소한다. 변경 요청은 정확한 관리자 Origin과 서명된 세션·유효한 역할을 검증한다.
- 정규 시즌은 월요일부터 7일, 매일 한 경기, 8명·10랩이다. **선택한 주 예약** 또는 **다음 주 7경기 예약**으로 편성한다. 매주는 관리자가 직접 편성할 수 있어 별도 주간 자동 편성은 선택 사항이다. 예선 준비를 보장하려면 첫 날 19:00 KST 전에 봉인한다. 기존 시즌 변경·충돌 시 재선정하지 않는다.
- 새 정규 시즌의 준비 시각은 예선 19:00, 본경기 19:30이다. 공개는 20:00 예선, 20:58 프리쇼, 21:00 본경기다. 과거 strict 시즌은 DB manifest에 봉인된 원래 생성 창을 사용한다. 종료·최종 순위·특별 DSQ의 공개를 서버 상태와 시각이 결정한다.

## 장애 판독

| 관측 | 조치 |
| --- | --- |
| 생성 작업 대기 · 예선 그리드 대기 | 관리자 조회 시각과 해당 봉인 정책의 준비 창, 스케줄러 전달 기록, 예선 READY 여부를 대조한다. |
| 생성 점유 만료 | 해당 단계의 lease 만료를 확인했다. 생성 창이 열려 있을 때만 기존 runner가 동일 약정으로 인계할 수 있다. 임의 DB 수정은 필요하지 않다. |
| 생성 실패 | 실패 단계와 시도 횟수는 D1 기록이다. 생성 Worker 로그의 같은 시각·단계 `RACING_GENERATION_FAILURE`와 대조한다. 서명 실패, 키 버전 부재, 시간 초과 등 허용된 코드만 출력한다. 원인을 분류할 수 없으면 GENERATION_INCOMPLETE다. 이 로그는 한 번의 wake에서 단계·코드별로 요약되며 영구 저장소를 추가하지 않는다. 특정 경기 귀속이 불명확한 경우 그대로 미확인으로 기록한다. |
| 준비 마감 경과 · 격리 | Premiere에서 시각을 넘긴 미준비 기록은 WAITING으로 둔다. 충돌은 격리 기록, D1 상태·R2 객체·키 버전·검증된 서명 입력과 대조한다. 동일 결과를 복원할 때까지 해당 경기 공개를 보류한다. |
| 관리자 로그인이 필요함 · 운영 권한 만료 | 본체 세션과 Racing grant의 역할·만료를 확인한다. 새 역할 발급은 별도 운영자 절차로 처리한다. |
| 환경 구성 또는 저장소 읽기 실패 | 본체의 `/admin/diagnostics`, `/admin/runtime-errors`와 Sites 소유자용 Worker 로그를 대조한다. 관리 화면은 별도 generator/reader의 CPU·가동 상태를 직접 확인할 수 없다. Worker 시작 전 오류는 해당 배포 로그에서 확인한다. |

## 지원 범위와 게시 승인

**판정** — 격리 D1과 R2를 사용하는 빌드 경로는 재현 가능하다. 이 계정에서 같은 토폴로지의 hosted Alpha 운영은 **BLOCKED**다. 현재 본체 manifest는 `d1: DB`, `r2: null`이며, 소유자용 Sites 조회에서 연결된 정기 작업 목록은 비어 있었다. 본체의 기존 외부 뉴스 수집 일정에는 손댈 필요가 없다.

| 구성 | Alpha에 필요한 범위 및 확인할 사항 |
| --- | --- |
| Racing 전용 D1 한 개 | 경기·시즌·grant·운영 감사만 저장한다. 기존 세 개의 Racing SQL은 `db/racing-phase3a/migrations/`에 있고 본체 Drizzle 0000~0020, v10 exporter에는 들어가지 않는다. Sites는 Site별 D1을 지원하나 기존 Site에 **두 번째 독립 binding** 및 별도 배포 역할을 부여하는 지원 경로와 실제 할당 ID는 미확인이다. 별도 공개 주소나 운영 DB 공유로 대체할 수 없다. |
| 비공개 R2 한 개 | `RACING_PRIVATE_OBJECTS`에 AES-GCM 경기 기록을 저장한다. 객체 목록·평문·주소를 클라이언트에 제공하지 않는다. 생성기는 읽기/쓰기, reader는 읽기 권한을 가져야 한다. 전용 버킷과 범위가 제한된 권한은 개별 확인 대상이다. |
| 사설 reader와 관람 게이트 | `RACING_BROADCAST_READER.fetch`는 외부 공개 경로 없이 승인된 시각의 스냅샷을 제공한다. 본체의 관람 핸들러는 사설 reader만 호출한다. 같은 앱의 관리자 **편성** 핸들러에는 별도로 Racing D1·승인된 Origin·active 쓰기 키가 필요하다. 편성 키의 배포 위치를 확인해야 한다. Sites 기본 manifest는 임의 service binding과 다중 Worker 연결을 보장하지 않는다. 실제 지원 계정·배포 단위·접근 권한을 확인한 뒤 연결한다. |
| 생성기와 스케줄 | 기존 `runner.scheduled → wake`가 예선·본경기 준비, READY/RUNNING/PROVISIONAL/FINAL의 시각 전환을 처리한다. 1분 주기의 wake를 승인안으로 제시한다. 이미 준비된 경기의 장면은 서버 시각으로 공개되고 영속 FINAL은 후속 wake까지 지연될 수 있다. Sites의 자동 작업 기능과 native `scheduled` 이벤트 전달은 다른 계약이다. 큐·시각·누락 후 catch-up 및 실행시간 한도를 해당 환경에서 확인해야 한다. 예정된 준비 시작과 종료 경계를 넘긴 미생성 기록은 재추첨하지 않는다. |
| 서명 입력과 KV | `RACING_BEACON.get(ref)`와 ECDSA P-256 검증 공개키가 필요하다. staging은 합성 서명자를 쓴다. 실제 운영에는 라운드·단계별 독립된 불변 기여값을 공급할 권한·서명자·보존 절차를 승인해야 한다. KV는 기존 시험 어댑터다. 승인된 공급원이 같은 읽기 계약을 제공하면 별도 KV는 필요하지 않다. 실제 공급자와 연결 경로는 미확인이다. |
| Secret과 복구 | 생성기는 봉인 입력 복호화 및 새 객체 암호화, reader는 버전별 복호화, 편성 프로세스는 active 암호화 권한이 필요하다. AES 키는 역할별 최소 버전/권한으로 제한한다. 서명 개인키는 독립 공급자에 둔다. 새 키와 이전 버전을 함께 배치해 복호화 검증 후 active를 변경한다. keyring·legacy 키가 없거나 잘못되면 닫힌 상태로 유지한다. 지역별 Sites에서 기존 Secret 수정은 재게시 전에도 영향을 줄 수 있다. |
| 백업과 비용 | 승인된 복구 계획에는 Racing D1·동일 시점 R2 사본·서명 입력, 분리 보관한 키와 KST 복원 검증 시각이 필요하다. Sites 버전 복원은 코드만 복원한다. 운영 D1과 R2를 함께 새 Site에 복제하는 일괄 백업·복원은 공식 기능으로 제공되지 않는다. D1은 Site당 최대 10GB, R2는 고정 Site별 용량 제한이 없다. 편집과 호스팅·트래픽·저장은 별도 사용량이다. 계정 잔여 사용량과 추가 과금 0원 보장은 미확인이다. |

**소유자 승인안.** 해당 SHA의 비공개 관리자 Alpha만 대상으로 독립 D1 1개, 전용 비공개 R2 1개, 생성기·reader·편성 역할 간 호출 및 전용 키 주입, 서명 공급원과 1분 wake를 승인한다. 별도 유료 상품·결제는 0원, 관람자는 지정 관리자 1명부터 시작한다. 승인 시 각 resource ID, 소유자·역할, 금액 상한 강제 여부, 철회 방법을 적는다. 추가 비용 방지·본체 DB 격리·reader 접근 제한을 입증할 수 없으면 실행을 보류한다. 플랫폼이 현 구조를 지원하지 않으면 소유자에게 대안을 다시 제출한다. 현재 작업에서는 위 리소스나 스케줄을 생성하지 않았다.

승인된 환경에서는 (1) 네 역할과 격리 리소스 ID를 대조하고 (2) Racing 전용 빈 DB에만 기존 0001~0003을 적용한다. (3) 과거·현재 키 복원 및 비공개 객체 검증 후 관리자가 시즌을 봉인한다. (4) 준비 → 10랩 → 시상/DSQ → FINAL의 실제 방송과 익명 차단, 지역별 서버 시각 및 실물 GPU·모바일 성능을 확인한다. (5) 미공개 정보 노출·결과 hash 충돌·저장소 혼선·비용 경보가 있으면 Racing wake를 중지하고 reader 연결을 철회한다. D1/R2 및 과거 버전 키를 보존한 채 승인된 마지막 본체 코드를 선택한다. 공개 Beta 및 정규 시즌에는 별도 승인이 필요하다.

[공식 Sites 안내](https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites) · [Sites 개발 문서](https://learn.chatgpt.com/docs/sites) · [기존 키 교체·복원 계약](https://github.com/darkkyoung/Holocron/blob/40c527deb5b3fd6e3eba0631bff7c51ecc2c2c15/docs/racing/9R_PHASE3F_HARDENING.md) · [Premiere 정책](https://github.com/darkkyoung/Holocron/blob/40c527deb5b3fd6e3eba0631bff7c51ecc2c2c15/docs/racing/PHASE_4B_PREMIERE.md)

## 격리 운영 QA 실행

```sh
pnpm install --frozen-lockfile
pnpm build
node scripts/test-racing-phase6a-operations.mjs
node --import ./scripts/sites-env.mjs scripts/test-racing-phase3b.mjs
node --import ./scripts/sites-env.mjs scripts/test-racing-phase3f-restore.mjs
```

첫 시험은 실제 빌드 Worker의 관리자 페이지·API와 독립 임시 D1 두 개를 사용한다. 유효·익명 세션, grant 누락, Origin 거부, scheduler의 일주일 7경기 편성, viewer 쓰기 차단, 준비 시각·lease 만료·생성 실패, 마감/strict 상태, 민감 필드 제외 및 본체에 Racing 테이블이 생기지 않는 조건을 확인한다. 합성 서명 입력을 누락하거나 임의 오류를 돌려준 경우 생성기 로그에 허용 코드만 남는지 점검한다. 이전 키링과 신규 버전 복원은 분리된 Miniflare 저장소에서 검증한다. 계정의 실제 키 복구, 실제 Cron, GPU·실기기·지역 시각은 hosted 승인 이후의 검증 항목이다.
