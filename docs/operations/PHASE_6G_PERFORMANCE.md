# Phase 6-G · 관리자 방송 성능과 v103 운영

## 현재 운영

2026-12-02 23:13:27 KST에 PR #24를 Sites v103으로 한 번 게시했다. 환경 revision 66, 배포 이벤트 `appgdep_6b10277898148191b1ae1249316e96eb`. GitHub HEAD `c5b8ee1e47f7fedf33a9acd6fdd7628c18a332b0`과 Sites 소스 `b8cb89e567e97fda0a1321fd2ff1ecf3acc2e4fd`의 tree는 `05db663f462219927edf9921f1e3c23b8709551f`로 일치했다. 운영 빌드에 해당 GitHub HEAD가 포함됐다. [게시 후보 PR #24](https://github.com/darkkyoung/Holocron/pull/24) · [승인 후보 CI](https://github.com/darkkyoung/Holocron/actions/runs/46855260825)

- 12/03 원본 pack SHA-256 `53794fbd4f78dec91fec795b5a040f3f0eb6217f3c9a445ca3256942431377d0`. 서버에서 81개 압축 블록을 모두 대조했고 공개 파일 83개에서 일치 블록은 0개였다. 공식 패키지 SHA-256 `02f5dc1f8a883a4047c71a1e159cf03de8309547433181ef75db31ddf0d3813a`. 빌드와 패키지의 358개 경로를 대조했고 hosting manifest 끝 LF만 달랐다. 기존 0000~0020 migration 입력·journal·v10 exporter는 동일했다.
- 관리자 시상식 시험을 일시정지한 채 종료를 기다린 뒤 **구간 마지막 장면으로**를 눌렀다. FINAL 8행, 종료 안내, 남은 일시정지 버튼 0개를 확인했다. 정규 편성은 revision 0, 12/03 예선 20:00·프리쇼 20:58·본경기 21:00 KST다. 일반 화면과 직접 관람 API는 COMING SOON을 반환했다. Sites 요청 로그에서도 직접 API의 HTTP 403을 확인했다. [운영 관리자](https://holocron.kr/admin/racing)
- v10 일관 백업 두 건을 validate하고 쓰기 없는 복원 계획을 생성했다. 23:12:00 KST 3,659행(Wallet 230, Ledger 718), SHA-256 `03b5db99a658e969672e448c103f89d985eb2ca13791a76987e2695761f00a07`. 23:14:33 KST 3,706행(Wallet 237, Ledger 739), SHA-256 `f2cdad2a60a9814dec4bc50d705fcaea430edff65e0213034e9c2801e187698f`. 전체 16개 데이터셋에서 기존 행 손실·변경 0건. 분석 세션 12, principal 7, wallet 7, 첫 방문·시작·출석 보상 각 7건이 늘었다. 모든 지갑 잔액이 원장 합과 일치했다. 편성 JSON·동일 pack 별도 보관 절차는 [6-F 운영 기록](PHASE_6F_RACING_BROADCAST_QA.md)을 따른다.

## 성능 비교

소유자 PC의 예선 끊김은 직접 관람 제보다. v102 원격 WebGL 카운터 1.74/1.56 FPS와 소유자 PC의 FPS는 서로 다른 관측이다. 당시 어댑터·GPU 시간이 없어 두 수치만으로 병목을 특정할 수 없다. 아래 표는 같은 Chromium 158, SwiftShader, DPR 1, 832×468, 동일한 v0.14 합성 예선 주행·선수 고정 후방 카메라에서 측정했다. 비교 순서는 기존→후보→후보→기존, 각 10초다. 후보 품질은 High로 고정했다. [로컬 v0.14와 방송 구현 대조](PHASE_6G_RENDER_PATHS.md)

| 루프백 응답 지연 조건 | 항목 | PR #24 두 회 | 6-G 두 회 |
|---|---|---:|---:|
| 165ms | 렌더 제출 FPS | 29.0 / 29.1 | 30.0 / 29.9 |
| 165ms | 추적 차량의 위치가 바뀐 프레임/초 | 21.5 / 21.7 | 27.4 / 27.4 |
| 165ms | 위치 변화 사이 간격 p95 | 166.4 / 166.5ms | 36.5 / 43.0ms |
| 350ms | 렌더 제출 FPS | 29.8 / 30.0 | 30.0 / 30.0 |
| 350ms | 추적 차량의 위치가 바뀐 프레임/초 | 1.1 / 2.6 | 26.9 / 26.8 |
| 350ms | 위치 변화 사이 간격 p95 | 867.7 / 866.9ms | 35.5 / 34.0ms |

165ms 조건에서 화면당 방향 변화 p95는 두 회 모두 기존 약 25.5°에서 후보 약 1.2°로 줄었다. 장면당 그리기 호출 중앙값 16→11, geometry 20→15, 삼각형 중앙값 7,840개였다. CPU 제출 및 비동기 GPU 시간은 실행마다 달랐으며 GPU 시간에 일관된 개선은 관측하지 못했다. 원자료에는 매회 프레임 간격, CPU·GPU 시간, DPR·캔버스, 요청 시작 간격·헤더까지 RTT, 메모리, React 커밋, 차량 인스턴스 및 효과 측정 조건이 있다. 표의 지연 조건은 실사용자 RTT의 추정치가 아니다. [네 조건의 16개 측정 원자료](phase6g/benchmark.json)

50ms 지연의 예선은 요청 간격 중앙값 555~556ms로, 위치 변화는 기존 26.3/27.2회에서 후보 27.8/27.8회로 차이가 작았다. 별도 합성 8인 본경기 GOLD 효과 구간(165ms 지연)은 기존 11.9/12.1회에서 후보 27.5/27.7회로 변했다. GOLD 기존 입력에서는 800ms를 넘긴 표본이 없었고 60단위 거리 기준이 7회 발동했다. 이 조건의 삼각형 중앙값은 7,728개로 같았다. 네 조건의 후보 8회 모두 복사한 진단 JSON을 검사했다.

## 별도 성능 후보

- RAF에서 이미 받은 좌표 사이를 1배속으로 재생한다. 약 900ms의 화면 버퍼, 최대 12개 표본을 사용한다. 표본이 부족하면 마지막으로 공개된 좌표에서 기다린다. 행 시각은 서버의 공개 cutoff 이하다. 방향은 짧은 회전 방향으로 보간한다. 워프·단절·Seek·경기/단계 변경 경계에서는 재설정한다. 정규 시계와 HUD는 계속 서버 시각을 따른다.
- 예선 자동 카메라는 이미 위치가 바뀐 선수를 추적한다. 수동 고정과 중계 이벤트 우선순위를 보존했다. 기존 트랙·차량 부품을 재사용해 공통 geometry/material을 공유한다. 동일 엔트리에서 poll마다 모델을 다시 만들지 않는다. 전력 선호는 브라우저 기본값이며 Low·Medium·High 또는 프레임 간격에 반응하는 Auto DPR을 선택할 수 있다. WebGL 초기화 실패 시 2D 지도로 관람한다.
- HUD·미니맵은 새 서버 장면에 맞춰 갱신하며 30Hz 렌더가 React를 구동하지 않는다. 대기 중 동일 응답은 같은 뷰를 재사용한다. 숨긴 탭은 polling과 RAF를 멈추고 돌아올 때 최신 장면을 요청한다. 정규 관람은 매번 승인된 현재 편성 한 행을 확인하므로 취소·revision에 오래된 값을 사용할 수 없다. 시험 reader는 편성 DB를 조회하지 않는다. 관리자 전용 Server-Timing은 정규 편성 읽기의 Worker 경과 시간(D1 왕복 포함)이다. SQL 엔진 CPU와 사용자 RTT는 별도다.
- 데이터 요청은 직렬이고 응답 후 500ms 간격을 유지한다. v102 운영의 인접 요청 간격 중앙값은 시험 548ms/정규 704ms였고 Worker wall time p50/p95는 각각 1/6ms, 157/162ms였다. 6-G 관리자 표시에서 요청 시작 간격, 요청부터 JSON 수신·처리까지, 편성 읽기, 실제 그린 프레임과 차량 위치 변화 빈도를 분리한다. 소유자 PC 실제 GPU 시간·RTT는 미측정이다.

## 실기기에서 확인하는 방법

1. 운영 v103의 [관리자 시험 재생](https://holocron.kr/admin/racing)에서 **예선**을 선택한다. 실제 주행 중 같은 선수와 후방 카메라를 고정하고 기기·해상도·브라우저 배율을 기록한다.
2. 성능 후보의 승인된 실행 환경에서는 같은 조건으로 **관리자 성능 진단**을 펼치고 High로 고정한다. 5초 이상 주행 후 **성능 진단 복사**를 눌러 JSON을 보관한다. FPS·프레임 시간 p95와 위치 변화 빈도·표본 간격을 함께 비교한다. GPU 타이머 미지원은 미측정으로 남긴다. Auto와 저사양 모바일은 별도 실행해 비교한다.
3. 운영에 추가 게시하기 전부터 개인 PC에서 동일 공급 경로를 비교하려면 후보 checkout에서 `pnpm install --frozen-lockfile`, `pnpm exec playwright install chromium`, `git worktree add --detach ../holocron-pr24 c5b8ee1e47f7fedf33a9acd6fdd7628c18a332b0` 후 아래를 실행한다. 저장소를 처음 열 때는 `gh pr checkout 25`로 후보를 선택한다. 창이 열리면 같은 후방 카메라의 예선을 네 번(기존·후보·후보·기존) 관람할 수 있다. 보고서에서 실제 GPU 모델 또는 SwiftShader를 확인한다. 이 명령은 합성 기록과 루프백을 사용한다.

```sh
RACING_BENCH_GPU=native RACING_BENCH_HEADED=1 node scripts/racing/benchmark-viewer.mjs ../holocron-pr24 local-pc.json
```

Windows PowerShell에서는 아래 세 줄을 실행한다. 일반 화면을 관람할 때와 같은 GPU 설정과 브라우저 배율을 사용한다.

```powershell
$env:RACING_BENCH_GPU="native"
$env:RACING_BENCH_HEADED="1"
node scripts/racing/benchmark-viewer.mjs ../holocron-pr24 local-pc.json
```

일반 PC 30FPS와 저사양 실기기 20FPS 목표는 소유자 기기 관측으로 판정한다. 운영에는 PR #24까지 게시했다. 성능 후보의 운영 반영, 12/03 실방송 결과 및 12/09~11 공개 Beta 결정은 별도다.
