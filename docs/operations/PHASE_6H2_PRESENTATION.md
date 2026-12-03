# Phase 6-H.2 · 단계별 Premiere 연출

[원형](https://github.com/darkkyoung/Holocron/tree/107708715afc21e71a1dfb2f9bacc8c6d6fe826b/prototypes/galactic-racing-v2)과 [PR #28](https://github.com/darkkyoung/Holocron/pull/28)을 비교했다. 이 후보는 v104 운영 게시와 별개다. 관람은 관리자 시험 방송의 예선·프리쇼·본경기·시상식 또는 FINAL 이후 Replay에서 확인한다.

| 단계 | 기존 봉인 pack으로 표시 가능 | 앞으로 생성하는 v2 pack |
|---|---|---|
| 예선 | 오프닝, 라운드, 위치 변화로 자동 추적, 누적 유효 기록 및 최종 그리드 | 진행 중인 시도만 추적. 완료 후 유효 랩 시간 또는 무효 공개. 라운드 종료 후 해당 라운드 결과를 기록순으로 발표 |
| 프리쇼 | 공개된 그리드, 프리쇼 제목, 표시 시계 기준 마지막 5초 스타트 라이트 | 원형 preshowCamera와 raceStage에서 서킷·코너·지름길 투어, 역순 선수 소개, 그리드·출발 cue 선택 |
| 본경기 | PR #28 중계, GOLD/HYPER 배너·효과, 공개 상태와 잠정 순위 | 현재 프레임과 이미 발생한 사건 기반 자동 컷, HYPER 충전·도약·복귀 단계, DNF 카드와 완주자 소개. GOLD는 발동부터 표시 |
| 시상식 | 공개된 입상자만 순차 등장, 순위별 클로즈업, 트로피와 축하, 조사·증거·판정·재시상, FINAL | 공개된 시상 사이클 시작 offset으로 1.8초 입장 동작까지 원형과 동기화 |
| 원형과 남은 차이 | 구형 기록에 없는 라운드 시도·사고 타이밍·감독 컷은 재구성하지 않는다 | 원형의 선행 완주 카메라와 미래 순위 기반 예고는 제외. 세부 차량 입자 효과와 모든 수동 카메라 프리셋의 픽셀 단위 재현은 부분 복원 |

**공개 경계.** 원형 ceremony-hud는 전체 Meeting의 결과를 읽는다. 후보는 같은 ceremonyState에서 이미 공개한 단계와 riders만 읽는다. ultimate-banner와 cinematicCamera의 내부 계획은 서버 측 생성기에 두고 현재 단계·선수·각도만 기록한다. broadcast-director가 완주 전에 최종 순위로 선택하던 컷은 미래 결과를 간접적으로 드러낼 수 있어 현재 프레임 기반 directRace를 채택했다. 프리쇼와 시상식의 카메라 움직임은 원형 scene 및 podium-scene의 경로와 구도를 재사용한다. 공개 창 6초, 요청 약 2초, 표시 지연 약 3초, FINAL Replay 30초 구간은 PR #26의 계약을 따른다.

**호환성.** v1 레시피는 v1 writer 경로를, 신규 레시피는 v2 writer 경로를 사용한다. 동일 합성 v1 레시피를 PR #28과 후보에서 각각 재빌드한 pack은 바이트 단위로 일치했다. SHA-256은 `ed56fca9942f2f253a77edc8d6e8b710b30edd2123f91368d6d630277360d69a`다. 빌드는 두 형식 모두 지원하며 원본 해시 확인과 6 MiB 상한을 유지한다.

## 합성 타임라인과 화면

왼쪽은 원형, 오른쪽은 관리자 세션의 후보 Worker다. 같은 엔진·예선·본경기 기록 해시를 확인한 뒤 같은 장면을 캡처했다. Linux Chromium, SwiftShader, 1280×800. 시간은 해당 합성 경기의 출발 기준이다.

| 순서 | 캡처 | 관찰점 |
|---|---|---|
| 1 | [예선](phase6h2/qualifying.webp) | 오프닝, R1 주행, R1 결과. R2 시작 −3,481.25초, R3 시작 −3,372초, 최종 그리드 −3,263초 |
| 2 | [프리쇼](phase6h2/preshow.webp) | 지름길, 선수 소개, 스타트 라이트. 프리쇼 −120초, 카운트다운 −5초 |
| 3 | [본경기](phase6h2/race.webp) | 경기·GOLD·포디엄 입장. 잠정 완주 +370.25초, 시상식 +403.25초 |
| 4 | [포디엄](phase6h2/podium.webp) | 3위 → 2위 → 1위 → 우승자 → 축하 |
| 5 | [판정과 재시상](phase6h2/investigation.webp) | 조사 +433.25초, 증거 +437.25초, 판정 +443.25초, 두 번째 3위 발표 +451.25초, FINAL +487.25초 |

[경계 테스트](../../scripts/test-manual-presentation.mjs)는 일반 경기, GOLD, HYPER, DNF, 특별 DSQ 합성 시나리오를 검사한다. 모든 예선 시도의 종료 1ms 전·정각, HYPER 발동 3초 전, DSQ 단계 경계와 재시상을 포함한다. 화면 비교는 위 GOLD·특별 DSQ 경기 한 건이다. 합성 레시피는 테스트의 key 함수로 qual7과 129를 사용하고 firstDay를 2090-01-02로 지정한다. [화면 캡처](../../scripts/racing/hud-capture.mjs)의 reference/candidate 모드는 같은 pack과 reference 빌드를 입력받는다. 실제 12/03 기록과 실기기 성능은 이번 검증에 사용하지 않았다.


## PR #28과 v2 방송 비용

동일한 v0.14 합성 예선과 GOLD 구간을 PR #28(v1)과 후보(v2)로 각각 2회, 기준 → 후보 → 후보 → 기준 순으로 측정했다. 각 실행 10초, 후방 카메라, High, DPR 1, 832×468 렌더 버퍼, 인위적 응답 지연 165ms다. 아래 바이트는 압축 전 LIVE 응답 본문이며 정적 자산을 제외한다.

| 장면 | 빌드 | FPS | 프레임 간격 p95 (ms) | 요청 수 | 응답 본문 합계 (B) |
|---|---|---:|---:|---:|---:|
| qualifying | pr28 | 29.7 / 30 | 34.9 / 43 | 5 / 4 | 37555 / 31000 |
| qualifying | presentation | 30 / 29.9 | 34.1 / 35.1 | 4 / 4 | 35694 / 35600 |
| gold | pr28 | 28.9 / 30 | 34.2 / 40.9 | 4 / 4 | 119219 / 119180 |
| gold | presentation | 30 / 29.7 | 36.1 / 34.6 | 4 / 4 | 122001 / 122157 |

동일 시각별 응답 바이트와 프레임 원자료는 [예선](phase6h2/qualifying.json) · [GOLD](phase6h2/gold.json)에 있다. 추가 감독 필드 때문에 본문 크기가 증가했다. 짧은 소프트웨어 렌더링 실험으로 실물 GPU나 Sites 부하를 일반화할 수 없다. 재현 시 RACING_BENCH_SEGMENTS=1, RACING_BENCH_PRESENTATION=1, RACING_BENCH_STAGE=qualifying 또는 gold로 [계측기](../../scripts/racing/benchmark-viewer.mjs)를 PR #28 체크아웃과 함께 실행한다.

같은 공개 시각 6개에서 응답 본문 합계는 예선 46,263 → 53,163 B(+14.9%), GOLD 178,595 → 182,945 B(+2.4%)였다. [구현 및 CI](https://github.com/darkkyoung/Holocron/pull/29/checks)

기존 Snapshot 시청자 회귀에서 증거 문구가 영상 카드와 하단 문단에 중복되는 문제를 확인했다. 증거 공개·판정에서는 카드가 문구를 담당하고, 이후 단계에서는 하단 영역이 기록을 유지하도록 수정했다.
