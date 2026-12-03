# HUD 복원 전후의 예선·본경기 계측

기준은 [PR #26](https://github.com/darkkyoung/Holocron/pull/26)의 `09d0da9aca9440569c8fda22179082b98f9e96e5`다. 두 관람기 모두 기준 버전의 v0.14 엔진과 projection으로 만든 같은 합성 기록을 읽는다. 예선은 첫 주행 선수, 본경기는 8명이 달리는 골드 궁극기 구간을 추적한다. 두 체크아웃에서 실제 Viewer, Three.js 장면 및 구간 reader를 번들한다.

## 실행 조건

한 Chromium 프로세스에서 실행마다 새로운 브라우저 컨텍스트를 열고 화면과 카메라를 준비한 뒤 10초씩 기준 → 후보 → 후보 → 기준 순서로 측정한다. 1280×800 뷰포트, 832×468 실제 렌더 버퍼, DPR 1, High, 후방 카메라, 로컬 HTTP 응답 대기 165ms가 공통이다. 같은 React 프로파일링 빌드와 렌더 프로브를 사용한다. 구간 요청마다 격리 SQLite에서 실제 편성 조회 코드와 gateway·reader를 실행한다. 고정 시각 비교는 0초부터 10초까지 2초마다 같은 입력을 두 reader에 보내 실제 직렬화한 응답 전체를 비교한다.

후보 체크아웃에서 아래 명령을 실행한다. `PR26_CHECKOUT`은 위 SHA로 체크아웃한 디렉터리다. Playwright가 설치한 Chromium 대신 별도 Chromium을 사용하면 `RACING_CHROME`에 실행 파일 경로를 지정한다.

```sh
RACING_BENCH_SEGMENTS=1 RACING_BENCH_STAGE=qualifying node scripts/racing/benchmark-viewer.mjs "$PR26_CHECKOUT" docs/operations/phase6h1/qualifying.json
RACING_BENCH_SEGMENTS=1 RACING_BENCH_STAGE=gold node scripts/racing/benchmark-viewer.mjs "$PR26_CHECKOUT" docs/operations/phase6h1/gold.json
```

[장면 렌더 루프](../../../prototypes/galactic-racing-v2/live-scene.ts)는 30FPS를 상한으로 둔다. FPS는 측정 구간의 WebGL 제출 수를 실제 경과 시간으로 나눈 값이며, 차량 위치 변화/초는 선택한 차량 모델의 변환 좌표가 실제 달라진 빈도다. 표본 수는 버전·장면마다 독립 실행 2회다. 기록한 JSON 바이트는 측정 구간 내 LIVE 본문만 집계한다. 초기 관람 화면·정적 자산·HTTP 헤더·압축에 따른 전송량은 제외한다. 소프트웨어 렌더러와 로컬 SQLite의 측정으로 소유자 PC, 모바일 GPU, 실제 Sites RTT·D1 비용은 판단할 수 없다.

## 관찰 결과

각 칸은 두 실행을 시간순으로 표시한다. 프레임 간격 p95는 실행마다 실제 WebGL 제출 간격에서 구했다.

| 장면 | 버전 | FPS | 위치 변화/초 | 프레임 간격 p95 (ms) | React 커밋 | LIVE 응답 | 본문 (B) |
|---|---|---:|---:|---:|---:|---:|---:|
| 예선 | PR #26 | 29.4 / 30 | 29.3 / 29.9 | 34.6 / 34.4 | 45 / 45 | 4 / 4 | 30669 / 31165 |
| 예선 | 복원 HUD | 29.9 / 30 | 29.8 / 29.9 | 48.5 / 35.6 | 45 / 45 | 4 / 4 | 31165 / 30926 |
| 본경기 GOLD | PR #26 | 29.8 / 29.8 | 29.7 / 29.7 | 34.1 / 35.2 | 45 / 45 | 4 / 4 | 119217 / 119217 |
| 본경기 GOLD | 복원 HUD | 30 / 29.9 | 29.9 / 29.8 | 34.2 / 35.2 | 45 / 45 | 4 / 4 | 119101 / 119255 |

평균 제출 빈도와 위치 변화는 후보의 두 장면 모두 29.8~30회/초였다. 예선 후보의 첫 실행에서 프레임 간격 p95가 48.5ms로 기준 34.4~34.6ms보다 길었다. 두 번째 후보 예선은 35.6ms였다. 본경기 p95는 두 버전 모두 34.1~35.2ms 범위였다. 짧은 2회 측정으로 예선 꼬리 지연의 원인이나 실기기에서의 지속 여부는 확정할 수 없다.

두 장면에서 시각을 맞춰 비교한 LIVE 본문은 각각 6/6개가 바이트 단위로 일치했다. 실시간 실행의 본문 합계는 요청 도착 시각에 따라 창에 포함된 행이 달라져 차이가 난다. 측정 시 순위표와 예선 라운드 또는 LAP 표시가 보이는지 확인했고, 성능 진단 복사와 추적 차량의 실제 이동도 각 실행에서 확인했다.

[예선 원자료](qualifying.json) · [GOLD 본경기 원자료](gold.json)
