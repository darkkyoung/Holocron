# Phase 6-B · Hosted Private Alpha 운영 판정

**BLOCKED · 운영 게시 0/1회, 실제 경기 0건.** 소유자는 Racing 전용 D1·비공개 R2 각 1개, 역할별 연결·키 복구·1분 실행과 관리자 Alpha 게시를 추가 지출 0원 조건으로 승인했다. 계정에서 사설 호출과 생성기 실행을 보장하는 배포 경로를 확인하지 못했다. 현재 운영 사이트는 v100이며 관리자에게 제공할 hosted Racing 관람 URL은 아직 없다. 본체 12/07, 공개 Beta 12/09~11은 목표일이다.

## 직접 확인한 기준

| 대상 | 관측과 한계 |
| --- | --- |
| 운영 본체 | 소유자 Sites 조회에서 holocron.kr의 최신 버전 v100, 배포 이벤트 `appgdep_6b0fb33e99288191aa1fcd24bd73e821` 성공, 환경 revision 66을 관측했다. 이 이벤트의 소스는 `31b0f4a341688ea1365d67fcbeaacbf9610e8392`이며 #19와의 tree 대조는 [v100 운영 기록](PHASE_6A_RUNTIME_RELEASE.md)에 있다. |
| 후보 | [PR #20](https://github.com/darkkyoung/Holocron/pull/20) HEAD `8b0bf64e9382f79292498a09dca84a6e8a193c99`, [CI 46821891983](https://github.com/darkkyoung/Holocron/actions/runs/46821891983) 성공. core, mobile, racing-alpha의 시험 범위와 SwiftShader 결과는 [격리 QA](PHASE_6A_RACING_QA.md)에 있다. |
| Sites 저장소·호출 | [운영 대상 manifest](../../.openai/hosting.json)는 본체 DB 하나와 빈 R2 설정을 선언한다. Sites의 Site별 DB·파일 저장, 비공개 Site 서비스 인증과 고객 HTTP 터널 등록 경로는 확인했다. 현재 계정에서 두 번째 물리 D1 및 역할별 버킷 권한, 본체→reader 호출, 별도 generator를 후보에 연결할 리소스 ID나 기존 전용 터널은 확인되지 않았다. |
| 실행·권한 | 본체의 Sites 연결 자동 작업은 0개였다. Sites의 프롬프트 기반 정기 작업은 [생성기](../../lib/racing-broadcast/runner.ts)의 native scheduled 이벤트를 전달한다고 보장하지 않는다. 기존 뉴스 수집 일정은 별개다. 서비스 인증만으로 HOLOCRON의 관리자 세션·역할을 부여할 수 없다. |
| 외부 계정·비용 | 연결 가능한 Cloudflare 플러그인 검색 결과 0개. Wrangler의 읽기 전용 whoami는 미인증을 반환했다. 계정별 R2 구독, 남은 무료 사용량, 초과 청구 차단 및 권한은 UNKNOWN이다. 이번 작업의 리소스 생성·구매·유료 구독·게시 시도는 각각 0건이다. |
| 운영 데이터 | 배포가 없으므로 운영 DB를 읽거나 새 백업을 만들지 않았다. 직전 검증본은 v100 사후 14:59 KST의 16개 데이터셋·3,441행이다. 실제 게시 직전에는 새 일관 백업과 validate/plan, Wallet·Ledger 대조가 필요하다. 기존 Journal·DDL·pending UNKNOWN의 수용은 유효하다. |

## 실행 환경 선택

| 경로 | 살릴 수 있는 구성 | 다음에 필요한 증거 또는 결정 |
| --- | --- | --- |
| 기존 Sites 안에서 실행 | 본체·관리자 UI와 세션을 그대로 사용한다. | 현재 도구에서 전용 DB 및 reader·generator용 분리된 바인딩과 native 1분 실행을 확인할 수 없었다. 계정에 해당 기능이 제공된다는 새로운 지원 답변과 실제 할당 절차가 있을 때만 재개한다. |
| 기존 비공개 독립 백엔드 | 이미 운영 중인 무과금 실행기가 있으면 생성기와 서명 검증 코드를 재사용하고 경기를 본체 밖에서 준비할 수 있다. | 지정 가능한 기존 실행기·연결이 필요하다. 본체에서 서버 간 인증된 관람·편성 호출을 분리한다. 호스트 간 관리자 권한 전달은 범위와 유효기간을 제한한다. 서명 개인키는 생성기와 분리하고 과거 키 복원을 입증한다. |
| Racing 전용 Cloudflare Workers Free | D1·비공개 R2·서비스 바인딩·UTC 1분 Cron을 지원한다. 본체는 Sites에 둔다. Workers 간 사설 바인딩은 가능하지만 Sites에서 다른 계정의 바인딩을 직접 참조할 수 있다는 증거는 없다. | 소유자가 기존 외부 계정을 지정하고 연결을 허가해야 한다. 기존 R2 구독과 계정 전체의 잔여 제공량, 초과 청구 방지 및 본체에서 호출할 인증 경로를 확인한다. Workers 지출 제한·알림만으로 R2 저장·작업 비용까지 0원이 보장되지는 않는다. |

후보의 [편성 API](../../app/api/admin/racing/route.ts)는 전용 D1·승인 Origin·봉인 키를 요구한다. 외부 백엔드로 가면 관람뿐 아니라 목록·편성도 서버 간 인증 경계 뒤로 옮겨야 한다. reader에는 시간에 맞는 스냅샷 조회만, 편성에는 세션별 grant와 허용 명령만, 생성기에는 봉인 객체 작성만 허용한다. reader에 임의 SQL·객체 쓰기 권한을 주는 구성은 채택할 수 없다. KV 추가는 필요하지 않다. [역할·데이터 계약](PHASE_6A_RACING_OPERATIONS.md)

[OpenAI Sites](https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites) · [Cloudflare 사설 바인딩](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/) · [Cron](https://developers.cloudflare.com/workers/configuration/cron-triggers/) · [Workers 한도](https://developers.cloudflare.com/workers/platform/limits/) · [지출 관리 범위](https://developers.cloudflare.com/billing/manage/spend-management/) · [R2 구독](https://developers.cloudflare.com/r2/get-started/) · [R2 요금](https://developers.cloudflare.com/r2/pricing/)

## 생성 CPU 측정

Cloudflare가 명시한 Workers Free의 Cron CPU 한도는 실행당 10ms다. 이 한도를 검토하기 위해 #20의 실제 qualify와 main을 각각 호출했다. Linux x64, Node v24.22.3, 8명·10랩, 워밍업 3회 후 서로 다른 합성 경기 12개. process.cpuUsage의 user+system이며 암호화·DB·R2·서명 검증·직렬화는 제외했다. 로컬 프로세스와 hosted Worker의 CPU 계측 범위는 다르다.

| 단계 | 로컬 CPU p50 | 최솟값~최댓값 | 10ms 초과 |
| --- | ---: | ---: | ---: |
| 예선 | 1.226ms | 1.056~5.300ms | 0/12 |
| 본경기 | 35.823ms | 19.767~115.353ms | 12/12 |

p50은 nearest-rank다. 본경기 측정값은 실행 순서대로 115.353, 36.540, 19.767, 26.180, 20.990, 34.654, 28.002, 35.823, 43.957, 61.083, 42.940, 71.221ms였다. 기존 Free Worker에 생성기를 그대로 배치할 수 있다는 근거가 부족하다. 외부 연결이 승인되면 제일 먼저 합성 경기 하나의 실제 scheduled CPU와 완료 여부를 확인한다. 한도를 넘으면 유료 전환이나 정각 재시도 없이, 기존 무과금 실행기로 생성만 분리하는 방안을 우선한다.

아래 명령을 후보 저장소 루트에서 의존성 설치 후 실행하면 같은 시드와 경로로 측정할 수 있다.

```sh
node --input-type=module <<'JS'
import { loadTestModules } from './scripts/test-module-loader.mjs';
const path = 'lib/racing/phase3a/engine.ts';
const bundle = await loadTestModules([path]);
try {
  const {qualify, main} = bundle.modules[path];
  function measure(fn) {
    const start = process.cpuUsage();
    const result = fn();
    const {user, system} = process.cpuUsage(start);
    return [result, (user + system) / 1000];
  }
  for (let i = -3; i < 12; i++) {
    const [grid, q] = measure(() => qualify('6b-qual-' + i, 10));
    const [, m] = measure(() => main('6b-main-' + i, 10, grid));
    if (i >= 0) console.log(i, q, m);
  }
} finally { await bundle.dispose(); }
JS
```

## 연결 확보 후 실행 순서

1. 대상 계정, 전용 D1·비공개 R2의 실제 ID, 역할별 접근, 지원 실행시간과 추가 청구 방지를 확인한다. 본체 DB와 분리된 빈 Racing DB에서만 0001~0003을 적용한다. 서명 개인키와 버전별 AES 키는 별도로 보관한다. 복구 담당자가 격리 복원으로 봉인 hash와 재생 결과를 대조한 뒤 리소스를 연결한다.
2. 격리된 hosted 후보에 scheduler grant가 있는 관리자로 접속한다. **레이싱 시즌 운영 → 커스텀 미니 시즌 예약**에서 1일·8명·10랩을 선택한다. 본경기 T는 10~17시 KST의 빈 정각 중 준비 시간이 남은 가장 가까운 슬롯이다. T−2시간 전에 봉인한다. 예선 준비 T−2시간, 본경기 준비 T−90분, 예선 공개 T−60분, 프리쇼 T−2분, 본경기 T 순이다. 정규 시즌은 19:00·19:30 준비, 20:00·20:58·21:00 공개를 유지한다.
3. 매분 실제 예약 시각·수신 시각·준비 완료 시각과 시도 횟수, 각 단계의 첫 허용 HTTP 및 3D 프레임 시각을 대조한다. 같은 경기의 중복 wake, 재접속, 누락된 wake 이후 재개와 마감 후 WAITING을 전용 시험 범위에서 확인한다. 봉인된 결과의 hash는 재연결·FINAL·Replay에서 일치해야 한다. 공개 전 API·정적 자산·오류 응답에는 미래 결과가 없어야 한다. DSQ가 없는 실경기는 그대로 기록하고, 특별 DSQ가 필요한 사례는 격리 증거로 구분한다.
4. 관리자 세션으로 관람·편성·진단·오류 로그를 확인하고 익명·일반 회원의 COMING SOON 및 직접 API 거부를 재확인한다. 본체에 추가할 정확한 후보의 CI와 새 백업을 대조한 뒤 승인된 1회 게시한다. 사후에 실제 URL, 경기 ID, 관람 권한, 게시 이벤트·환경 revision, 사후 데이터 대조를 기록한다.
5. 리소스 혼선, 공개 전 결과·권한 누출, 서명·봉인 불일치, 데이터 손상 또는 과금 가능성이 발견되면 Racing 실행과 연결을 중지한다. 경기·키 이력은 보존하고 원본 재생성·임의 DB 보정을 하지 않는다. 공개 Beta 여부는 실제 운영 증거로 별도 결정한다.

## 실기기 확인표

- 관리자 계정으로 휴대전화 Safari/Chrome에서 예선과 본경기를 연다. 기종·OS·브라우저·네트워크와 첫 화면 시각, 회전 후 8명·랩·HUD 가독성을 기록한다.
- 실제 GPU 브라우저에서 3D/2D 상태, 카메라 전환과 시상 재생을 확인한다. 측정이 가능하면 첫 프레임 시간과 관측 구간을 함께 기록한다.
- 탭 잠금·복귀와 네트워크 전환 뒤 서버 기준 진행을 대조한다. FINAL 전 Seek 거부, FINAL 후 일시정지·Seek·순위 일치를 확인한다.
- 로그아웃 후 같은 관람 주소에서 COMING SOON을 확인한다. 세션·개인정보·봉인 원본은 화면 기록에서 제외한다.

실물 기기, 운영 GPU·CDN·예약 오차, 운영 전용 키 복원, 실제 시상·FINAL·Replay 및 Alpha 오류 로그는 이번 단계에서 미측정이다. 본체 v100의 오류 로그는 현재 인스턴스 기준 24시간 정책을 유지한다.
