# Galactic Racing · 예선 끊김에서 클라이언트 Premiere까지

## 문제와 판단

Galactic Racing은 v0.14 엔진의 8명·10랩 경기를 3D로 중계한다. 소유자는 실제 PC에서 v102 예선이 기존 로컬 프로토타입보다 심하게 끊긴다고 보고했다. 원격 환경에서 별도로 관측한 1.74·1.56 FPS로 소유자 PC의 원인을 단정할 수 없었다. 화면이 초당 몇 번 그려지는지와 그 화면에서 차량 좌표가 몇 번 바뀌는지 각각 측정했다. [재현 경로와 관측 조건](../operations/PHASE_6G_RENDER_PATHS.md)

## 방송의 변화

```mermaid
flowchart LR
  A["v0.14 로컬<br/>전체 기록·자체 시계"] --> B["서버 Snapshot<br/>현재 장면만 제공"]
  B --> C["수동 Premiere<br/>봉인 기록을 Sites에 포함"]
  C --> D["PR #25<br/>좌표·yaw 보간 개선"]
  D --> E["PR #26<br/>공개 구간·로컬 재생"]
```

1. **v0.14 로컬**은 전체 기록을 처음에 읽었다. RAF는 재생 위치에서 앞뒤 장면을 찾아 보간했고, HUD는 별도 간격으로 업데이트했다. 서버 왕복이 재생의 입력 빈도를 정하지 않았다.
2. **Snapshot Polling**은 방송 시작 시각, 공통 순위, 예선·프리쇼·본경기·특별 DSQ의 순차 공개를 서버에서 결정했다. 당시 신뢰할 수 있는 입력은 서버가 현재 보여줄 수 있다고 판정한 단일 장면이었다. 응답을 받은 후 500ms에 다음 요청을 보내므로 실제 샘플 간격에는 네트워크와 처리 지연이 더해졌다.
3. **사전 생성형 수동 Premiere**는 Sites의 기존 Worker와 관리자 권한을 활용했다. 독립 D1/R2·사설 reader·생성기·주기 실행은 현재 계정에서 무과금의 지원 구조를 입증하지 못했다. 경기 연산을 오프라인으로 옮기고 불변의 봉인 pack을 서버 번들에만 넣었다. 경기의 생성 시점과 공개 시점을 분리했다. [호스팅 조사](../operations/PHASE_6B_HOSTED_ALPHA.md) · [수동 Premiere](../operations/PHASE_6C_MANUAL_PREMIERE.md)
4. **PR #25**는 제한된 표본으로 만든 약 900ms 위치 버퍼, 최단 경로 yaw 보간, 실제 움직이는 예선 차량 추적, 그래픽 품질·DPR 진단을 추가했다. 네 조건에서 버전별 10초 측정을 두 번씩 총 16회 수행했다. 예선 350ms 응답 지연 조건에서 추적 차량 위치 변화는 초당 1.1·2.6회에서 26.9·26.8회로 회복했고, WebGL 출력은 약 30 FPS였다. 다른 조건의 수치를 이 경우에 그대로 적용할 수 없다. [16회 측정 자료](../operations/phase6g/benchmark.json) · [결과 해석](../operations/PHASE_6G_PERFORMANCE.md)
5. **PR #26**의 방향은 소유자가 정했다. 한 번 생성한 동일 경기를 각 브라우저에서 시청한다는 제품 정의에 맞춰 공개된 6초 창, 약 2초 요청, 약 3초 표시 여유를 사용한다. 좌표·카메라·HUD·이벤트를 한 표시 시계로 읽는다. FINAL 이후에는 30초 길이의 필요한 구간을 받아 Pause·배속·Seek를 처리한다. [구간 재생 설계](../operations/PHASE_6G1_CLIENT_PREMIERE.md) · [ADR 0001](../architecture/adr/0001-client-side-racing-premiere.md)

## 계측과 해석

같은 합성 예선·고정 선수·후방 카메라·832×468·DPR 1에서 Chromium SwiftShader로 165ms 인위적 응답 대기, 버전당 10초 두 번을 비교했다. 초당 위치 변화는 렌더 프레임 중 추적 차량의 좌표가 실제로 달라진 횟수다.

| 관측 항목 | v103 소스 | PR #25 | PR #26 |
|---|---:|---:|---:|
| WebGL FPS | 30 | 30 | 29.3~30 |
| 초당 위치 변화 | 22.5 | 27.4~27.5 | 29.2~29.9 |
| 10초당 응답·편성 SELECT | 15 | 15 | 4 |
| 10초당 비압축 JSON | 13.6 kB | 13.9 kB | 31.1 kB |
| 구간 방식 표시 지연 | 해당 없음 | 해당 없음 | 2.64~2.75초 |

한 시청자의 로컬 SQLite 조회를 이용한 선형 모형에서 100명은 초당 약 150→40회, 1,000명은 약 1,500→400회다. 2초 요청 간격만 적용한 계획값은 1,000명당 초당 약 500회다. 이 숫자에는 로그인 폭주, 네트워크·DB 큐잉, 인스턴스 분산, 오류 재시도, 압축·과금이 포함되지 않는다. 별도 로컬 workerd 동시 요청은 32/32 정상 응답을 확인한 기능 시험이다. 운영 용량, 실제 D1 왕복 시간·Worker CPU, 하드웨어 GPU와 실물 모바일 성능은 미측정이다. [브라우저 원자료](../operations/phase6g1/viewer.json) · [구간 크기 원자료](../operations/phase6g1/wire.json) · [측정 정의 및 계산](../operations/PHASE_6G1_STREAM_BENCHMARK.md)

## 컴퓨터공학과 연결

| 분야 | 이 사례에서 설명할 내용 |
|---|---|
| 컴퓨터 네트워크 | 응답 이후 polling은 지연과 샘플 간격을 결합한다. 구간을 함께 보내면 요청은 줄고, 겹치는 창 때문에 총 바이트는 늘어난다. |
| 분산 시스템 | 서버 시각은 공개의 기준이고 단조 브라우저 시계는 화면 진행에 쓴다. 재접속은 최신 구간으로 이동하며 늦은 응답으로 화면을 되감지 않는다. |
| 소프트웨어 공학 | 엔진의 공식 결과, time-gated reader 및 표시를 분리했다. 권한·공개 경계와 이미 승인된 프레임의 동일성을 패키지 단계에서 회귀 검증한다. |
| 컴퓨터 그래픽스 | RAF, 좌표·yaw 보간, 카메라의 추적과 HUD 갱신은 각각 비용과 갱신 빈도가 다르다. 고정된 FPS의 화면에서도 좌표가 수신될 때만 바뀌면 움직임이 끊겨 보인다. |

후속 개선의 우선순위는 중복 구간 전송량 측정과 재접속 내성 검증이다. 여러 경기의 Replay가 누적되면 경기 ID와 엔진·자산 버전을 기준으로 독립 저장 및 계층형 아카이브를 검토한다. 운영 시점과 투자 규모는 실기기 및 실제 부하 증거로 정한다. [대안 비교](../architecture/adr/0001-client-side-racing-premiere.md)

## 기여와 검증 근거

소유자는 실제 PC 끊김을 발견하고 방송의 제품 정의, 미래 경기 비공개, 비용 범위와 관리자 출시 범위를 정했다. AI 작업에서는 기존 데이터 경로 비교, 보간 및 구간 재생 구현, 격리 계측·회귀, 근거 문서화를 수행했다. 사람이 GPU를 직접 측정했다거나 운영 규모를 입증했다는 주장은 이 기록에 포함하지 않는다.

| 단계 | 코드 | 검증 |
|---|---|---|
| 로컬 v0.14 | [프로토타입 기준 1077087](https://github.com/darkkyoung/Holocron/tree/107708715afc21e71a1dfb2f9bacc8c6d6fe826b/prototypes/galactic-racing-v2) | [기존 v0.14 테스트 기록](https://github.com/darkkyoung/Holocron/blob/40c527deb5b3fd6e3eba0631bff7c51ecc2c2c15/docs/racing/9R_V014_MEASURED_QA.md) |
| 수동 Premiere | [PR #22 / 72f05c5](https://github.com/darkkyoung/Holocron/pull/22) | [CI 46830934381](https://github.com/darkkyoung/Holocron/actions/runs/46830934381) |
| v103 | [PR #24 / c5b8ee1](https://github.com/darkkyoung/Holocron/pull/24) | [CI 46855260825](https://github.com/darkkyoung/Holocron/actions/runs/46855260825) |
| 보간 개선 | [PR #25 / 294dd0e](https://github.com/darkkyoung/Holocron/pull/25) | [CI 46901757921](https://github.com/darkkyoung/Holocron/actions/runs/46901757921) |
| 구간 재생 | [PR #26 / 09d0da9](https://github.com/darkkyoung/Holocron/pull/26) | [CI 47030963569](https://github.com/darkkyoung/Holocron/actions/runs/47030963569) · [운영 적용 기록](../operations/PHASE_6G2_PREMIERE_RELEASE.md) |

## 2026-12-03 · 원형 방송 HUD의 복원

소유자가 v104를 관람하면서 로컬 v0.14에서 보던 순위표와 선수 정보가 영상에서 빠진 것을 확인했다. 웹 후보는 이미 공개된 같은 표시 프레임으로 순위표·랩·이벤트·미니맵을 그린다. 로컬 원형의 전체 경기 객체를 읽는 컴포넌트를 그대로 옮기면 공개 범위가 달라진다. 누적 예선 최고 기록에서 해당 라운드의 무효·완료 시도를 복원할 수 없으므로 화면에는 실제로 집계 가능한 유효 기록 보유 인원을 표시한다. [기능별 대조](../operations/PHASE_6H1_HUD.md) · [동일 경기 화면 비교](../operations/phase6h1/SCREENSHOTS.md) · [성능 측정](../operations/phase6h1/PERFORMANCE.md)

## 2026-12-03 · 시점별 방송 연출 확장

원형의 완주 카메라는 최종 도착 순서를 미리 읽어 다음 선수를 고른다. 웹의 v2 pack은 현재 프레임과 공개된 사건으로 감독 컷을 고르고, 시도가 끝난 시점부터만 해당 예선 기록을 전달한다. 원형과의 차이·구형 레시피 보존·전송 비용은 [단계별 연출 검증](../operations/PHASE_6H2_PRESENTATION.md)에 기록했다.
