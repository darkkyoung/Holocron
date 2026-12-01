# Phase 4-B · 관리자 전용 Racing Premiere

2026-12-01 KST. 기준은 [PR #10](https://github.com/darkkyoung/Holocron/pull/10)의 `36a58763bbae925c0c9b2b135fe3d03ea4962d90`이다. 전체 서비스와 이전 증거는 [프로젝트 인계](../PROJECT_HANDOFF.md)에 있다.

## 생성과 공개

| 정규 경기 KST | 생성 Worker | 웹 관람 |
| --- | --- | --- |
| 시즌 봉인 | 기존 8개 슬롯·일정·엔진·독립 입력과 새 생성 정책 `premiere-v1`을 불변 manifest에 묶는다. | 일반 사용자는 COMING SOON. |
| 19:00부터 | 예선 준비 가능. | 관리자도 공개 시각 전 경기 장면을 받을 수 없다. |
| 19:30부터 | 준비된 예선 그리드로 본경기를 생성한다. 늦게 깨어난 runner는 같은 wake에서 예선→본경기 순으로 처리할 수 있다. | 두 기록이 모두 READY여도 같은 제한이 적용된다. |
| 20:00 / 20:58 | 예선 준비 창 종료. 이후 본경기 준비는 21:00 직전까지 가능하다. | 예선 도입·예선·그리드, 20:58부터 프리쇼. |
| 21:00 | 이미 검증한 본경기 기록을 사용한다. | 서버 시각에서 경기 시작 시각을 뺀 위치를 재생한다. 공개 경계에서 별도 생성·Cron 완료를 기다리지 않는다. |
| 완주·시상식·FINAL | 잠정→FINAL을 기존 스케줄러가 기록한다. | 10랩·포디엄·특별 DSQ 조사/재시상은 기존 타임라인을 따른다. 정식 FINAL과 종료 시각을 모두 만족해야 Seek와 공식 점수가 열린다. |

19:00·19:30은 이번 Alpha의 **준비 시작 기본값**이다. 사용자 지정 시즌은 그 경기의 예선보다 60분, 본경기보다 90분 먼저 준비한다. 새 실제 Cron은 설정하지 않았다. 해당 창에 격리 runner를 깨우고 서명된 입력을 공급하는 일은 스테이징 승인 범위다. 준비 마감 시각 이후 새 결과를 생성하거나 재추첨하지 않는다. 미준비 단계는 WAITING으로 남으며, 운영자는 해당 건의 실패·lease·서명·객체 저장 상태를 조사한다. 이미 저장된 결과와 원장은 수리 목적으로 덮어쓰지 않는다.

기존 strict 시즌은 manifest의 `strict-scheduled-start-v1`에 따라 이전 시각 계약으로 실행한다. 재봉인 요청, 재시작, 재접속으로 기존 시즌이 Premiere로 바뀌지 않는다. v0.14 계산기, 서명 검증, 분리된 입력, AES-GCM 키 버전·복원, lease/CAS, private R2 검증과 D1 결과를 그대로 사용한다. Reader는 시각에 맞는 한 장면만 반환한다. 생성 입력·전체 프레임·미래 순위는 브라우저로 보내지 않는다.

## Private Alpha 관람과 운영

`/racing`의 SSR과 `/api/racing/watch`가 각각 기존 관리자 세션을 검증한다. 일반 회원·익명 방문자는 COMING SOON을 보고, 직접 API·archive·offset 요청은 403이다. Alpha 시청 요청은 같은 출처 쿠키를 보내고, 사설 reader로 넘길 때는 자격 증명을 제거한다. 응답은 private/no-store이며 세션 만료 시 다음 조회에서 플레이어를 닫는다. 관리자 관람과 시즌 쓰기 권한은 구분된다. 편성·취소·프로필 수정은 기존 별도 grant, 만료 및 Origin 검사를 거친다.

격리 reader에는 외부 route를 연결하지 않는다. 계획된 게시 단위는 본체, 관리자 Private Alpha, 공개 Beta, 정규 시즌이다. 다음 단계마다 시청 범위와 인프라 승인을 따로 받는다. 이번 PR은 신규 CDN, 공개 버킷, 추가 보안 서비스나 운영 migration을 요구하지 않는다.

## AI 보호값

4-A의 공유 40회/KST 일 상한은 정상적인 여러 회원이 서로의 요청을 소진할 수 있어 제거했다. 회원의 일일 사용 횟수에는 상한을 두지 않는다. 비회원 3회/KST 일, 관리자 제재, 회원당 동시 1개·3회/분·8회/시간, 서비스 전체 동시 3개는 유지한다. 서비스 월 비용은 기존 관리자 예산 설정과 모델별 최대 예약액으로 입장 시점에 제한한다. 예산 소진은 모든 이용자에게 적용되는 운영 중단 사유다. 비회원 식별의 NAT/기기 변경 한계는 [4-A 기록](../operations/PHASE_4A_FREE_AI.md)에 있다.

| 운영자 조정안 | 현재 구현 및 적용 제안 |
| --- | --- |
| 월 비용 상한·경고액 | 기존 관리자 Credit 정책 화면에서 revision 검증·변경 이력을 사용한다. 실단가 확정 후 경고·상한을 정한다. 기존 예약액을 소급 감액하지 않는다. |
| 분·시간 속도와 전체 동시성 | 위 값은 현재 서버 상수다. 실제 Alpha 사용량이 확보되면 관리자 전용 revision에 묶고 제한 범위·사유·권한·변경 이력을 검증해 다음 admission부터 적용하는 방안을 제안한다. 이번에는 새 정책 편집기나 DB 스키마를 추가하지 않았다. |
| 회원 일일 횟수·비회원 3회·Provider OFF | 고정 제품 정책. 운영 비용을 바꾸는 조작이 회원 일일 횟수나 Provider 공개 승인을 바꾸지 않는다. |

## 재현과 측정 범위

저장소 루트에서 `pnpm install --frozen-lockfile`, `npm ci --prefix prototypes/galactic-racing-v2 --ignore-scripts`, `pnpm build` 순으로 준비한다. 모든 시계·계정·서명값·키·저장소는 테스트 전용이다.

| 격리 검증 | 재현 명령 및 관측 |
| --- | --- |
| Premiere·공식 기록 | `node --import ./scripts/sites-env.mjs scripts/test-racing-premiere.mjs --browser`. 실제 v0.14, 격리 D1/R2/KV에서 2개 단계가 각각 1회 READY. 예선 1ms 전 객체 읽기 0회, 예선 공개 후 1개, 본경기 공개 후 2개. 정각에 생성 호출 없이 8명 첫 장면. 재접속·FINAL·Seek 후 공식 원본 동일. 실제 빌드 HTML→관리자 쿠키→API→사설 reader→WebGL 경로도 같은 테스트에서 실행한다. |
| 공개 경계·클라이언트 회귀 | `node --import ./scripts/sites-env.mjs scripts/test-racing-phase3c-shell.mjs`, `node scripts/test-racing-phase3c-assets.mjs`, `node scripts/test-racing-phase3c-http.mjs --browser`. HTML/RSC·직접 API 및 만료 세션, 고정 시나리오에서 1~10랩·Hyper/Gold·카메라·HUD·특별 DSQ·재시상·일시정지·두 클라이언트 재접속·FINAL 커서. |
| 기존 체계 | 3-A 스토리지·권한·불변성, 3-B 운영, strict 시즌 3-C runner/workerd, 3-F 키 복원 및 v1~v14 회귀. 과거 strict 생성 지연 수치는 Premiere 정각 지연 측정값으로 전용하지 않는다. |
| 무료 AI와 본체 | `node --import ./scripts/sites-env.mjs scripts/test-free-ai-phase4a.mjs`. 0020·0021·0022 각각 한 KST 날짜 한 회원이 10분 간격으로 41건 승인. 월 비용·비회원·제재 검사 유지, 실제 Provider 0건. 뉴스·작품·퀴즈·계정·Credit·백업과 TS/Lint/Build는 PR Checks에 기록한다. |

브라우저 측정은 Linux Chromium 및 SwiftShader다. 390·360px 화면은 브라우저 viewport다. 실제 모바일·하드웨어 GPU·호스팅 CDN·클라우드 비용/성능·실제 Cron 오차는 **BLOCKED**다. 첫 프레임 전달에는 여전히 복호화·네트워크·WebGL 준비 시간이 필요하다.

## DB 무변경 배포 후보와 결정 기준

| 설치 상태 | 본체 별도 후보에 필요한 작업 |
| --- | --- |
| 0020 / 백업 v10 | 승인된 운영 소스에서 시작해 본체 변경만 선별한다. 기존 migration 입력·v10 exporter·저널 해시를 대조한다. 현재 전체 트리는 0021과 0022를 포함한다. |
| 0021 / v11 | 같은 방식으로 v11 exporter를 유지하고 0022가 배포 입력에 따라 자동 적용되지 않는지 확인한다. |
| 0022 / v12 | 이번 변경에 추가 DDL은 없다. 설치 journal과 실제 런타임, 최신 복원 및 미결 거래까지 확인해야 후보를 승인할 수 있다. |

Racing 전용 스키마는 `db/racing-phase3a/`에 있으며 본체 `drizzle/`에 편입하지 않았다. Sites는 Worker보다 pending migration을 먼저 적용할 수 있다. 운영 기준 불명 상태에서 파일을 삭제해 버전을 맞추거나 journal을 편집하지 않는다. 출시 후보를 실제로 만들거나 배포하려면 운영 기반 소스 식별과 승인이 선행돼야 한다. 최신 전체 백업, `invalid_search_debit` 복원 조건, 제재·비용 예약 보존은 [별도 게이트](../operations/PHASE_4A_FREE_AI.md)다.
