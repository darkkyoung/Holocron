# Phase 6-A · 비공개 Racing Alpha 검증

[운영 준비와 승인 항목](PHASE_6A_RACING_OPERATIONS.md) · [개발 원본 PR #11](https://github.com/darkkyoung/Holocron/pull/11) · [본체 기준 PR #19](https://github.com/darkkyoung/Holocron/pull/19)

## 화면과 재현 방법

통합된 관리자 관람 화면은 `/racing`이며 편성·운영 화면은 `/admin/racing`이다. 일반 방문자는 `/racing`에서 COMING SOON을 본다. 새 CI의 **racing-alpha** 작업에서 `racing-alpha-isolated-<HEAD>` 아티팩트를 받으면 빌드된 화면을 확인할 수 있다. `alpha-v14-mobile.png`가 390px Chromium에서 찍은 관리자 Premiere이며, `live-3d-1440.png`, `live-3d-390.png`, `live-3d-360.png`는 같은 관람 컴포넌트의 화면이다.

격리 체크아웃에서 다음 명령을 실행한다. 브라우저 테스트는 로컬 workerd와 합성 세션을 만들고, 실제 D1/R2/KV 계정·키·도메인 없이 종료한다. Node 22와 잠금 파일에 지정된 pnpm을 사용한다. 이미 설치된 Chromium을 사용하려면 `RACING_CHROME`을 해당 실행 파일의 경로로 지정할 수 있다.

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm build
node --import ./scripts/sites-env.mjs scripts/test-racing-premiere.mjs --browser
node --import ./scripts/sites-env.mjs scripts/test-racing-phase6a-operations.mjs
node scripts/test-racing-phase3c-http.mjs --browser
node scripts/test-racing-phase3c-assets.mjs
node scripts/test-racing-v14.mjs
for suite in phase3a phase3b phase3f-restore; do
  node --import ./scripts/sites-env.mjs "scripts/test-racing-${suite}.mjs"
done
```

### 내 PC에서 직접 관람

GUI가 있는 PC의 터미널에서 위의 설치·빌드를 한 번 마치고 다음을 실행한다.

```sh
node --import ./scripts/sites-env.mjs scripts/test-racing-premiere.mjs --inspect-replay
```

Chromium이 1280×800 창을 열고 합성 경기를 FINAL까지 진행한다. 터미널에 안내가 뜨면 화면은 본경기 18초에 정지해 있다. **재생**을 눌러 움직임을 보고 **중계 대상**과 **시점**으로 카메라를 바꿀 수 있다. **다시보기 위치**로 이동하거나 **공식 결과**에서 최종 순위를 확인한다. 터미널에서 Enter를 누르면 창과 격리 저장소가 정리된다. 브라우저의 `alpha.test` 주소는 해당 창에서 로컬 빌드로 연결된다. 이 관람 모드는 운영 인증정보나 공개 서버를 사용하지 않는다. Linux Chromium에서 직접 관람 모드의 1280×800 렌더·18초 대기·터미널 Enter 정상 종료를 검증했다. Windows/macOS의 실제 창 조작은 미확인이다.

## 격리 검증 결과

| 검사 | 확인한 결과 |
| --- | --- |
| 엔진 및 보존 | v0.14 계약 400경기, 과거 v0.13 고정 기록 20개 해시 일치, v1~v14 재생 선택, 별도 20개 시드에서 v0.14 단계별 생성과 전체 생성 일치. 원본의 엔진 소스 해시 검증 통과. |
| 본체·저장소 분리 | 본체 0000~0020만 적용한 합성 D1에서 Racing 테이블 0개. Racing DDL 3개는 전용 로컬 D1에서만 적용했다. 별도 R2의 봉인 파일과 로컬 서명기의 서명을 사용했다. |
| Premiere | 서버 시각을 제어해 19:00 KST에 예선만 준비되고, 19:30에 본경기가 준비되는 것을 독립적으로 관측했다. 양쪽 봉인 기록의 재시도 횟수는 1이었다. 20:00 전 공개 reader의 저장소 읽기 0회, 20:00 예선·20:58 프리쇼·21:00 본경기가 예정대로 공개되고 미리 만든 공식 순위는 변경되지 않았다. 기존 strict 시즌의 20:00/21:00 생성 제한을 별도 테스트했다. |
| 실제 빌드의 관리자 경로 | Chromium에서 익명 화면과 직접 watch API의 403을 확인했다. 서명된 관리자가 실제 Worker의 HTML·클라이언트 자산·watch API로 예선→프리쇼→8명 3D 본경기를 열었다. 14초 늦게 다시 접속한 뒤 경과 시간, 수동 카메라, FINAL 진입·다시보기·18초 Seek·일시정지를 확인했다. 세션 해제 후 순위가 사라지고 COMING SOON으로 돌아갔다. |
| 관리자 편성·진단 | 빌드된 SSR/API에서 익명 차단, 관리자 session·Origin·viewer/scheduler 역할, 7경기 편성, 생성 실패·lease 만료·마감 상태를 확인했다. 별도 Racing D1을 사용했다. |
| 방송·시상·공개 경계 | 동일 관람 컴포넌트에 증거용 특수 경기의 시간순 프레임을 공급했다. 실제 HTTP에서 1~10랩과 첫 포디엄, 특별 DSQ 조사·증거·판정·재시상을 확인했다. Hyper 예고 T−3초, Gold·Hyper와 DNF 수동 카메라, HUD, 미니맵, WebGL 불가 시 2D 전환을 검증했다. |
| 시계·부하 | 시각이 틀린 별도 브라우저와 서버 시계가 같은 두 관람 화면에서 경과 시간이 일치했다. 지연된 FINAL 전환에서 서버 시각 +100ms, 공개 경과 +100ms. 합성 HTTP 동시 접속/재접속 각 64개 요청의 로컬 p95는 각각 66.8/24.3ms. 실제 CDN·전 세계 서버 시각·호스팅 Worker 성능은 미측정이다. |
| 장애와 복구 | 비정상 서명, 공급원 단절, 세대 생성 충돌 격리, 만료 lease 회수, 완료 응답 유실과 재시도, 스냅샷 지연에 대한 대기 화면을 확인했다. R2 실패 후 32개 동시 요청에서 저장소를 총 2번 읽었다(실패 1회, 공유 재시도 1회). D1 오류에서 회복했으며 별도 로컬 경로로 D1+R2 복원 후 과거 키 2개와 기존 형식으로 동일한 FINAL과 재생 프레임을 읽었다. 누락·오류 키는 거부했다. |
| 공개 자료 경계 | 빌드된 공개 JS 등을 포함해 공개 자료 62개에서 키 설정명·비공개 원본 표식을 검사했다. 서로 다른 이후 결과를 가진 두 합성 경기의 동일한 12초 공개 응답이 같았고, FINAL 전 Seek는 409였다. |

## 렌더 성능과 잔여 확인

Linux Chromium에서 ANGLE Vulkan SwiftShader로 측정했다. 960×540 뷰포트, 따뜻한 로컬 서버, 새 브라우저 컨텍스트 5개에서 탐색 시작→첫 WebGL 프레임은 **p50 215.8ms / p95 336.6ms / p99 336.6ms**였다. 1440px 수동 카메라 뷰에서 2초 표본은 **23.0 FPS**였다. 390px·360px 뷰포트에서도 WebGL2 프레임을 읽었다. 전체 표본, 환경, 화면과 HTTP 결과는 CI의 `3e-render.json`, `3e-http.json`, `3e-recovery.json` 등으로 실행별 생성된다. 본문의 수치는 2026-12-02 KST 격리 체크아웃 실행값이다.

실물 휴대전화·하드웨어 GPU·Windows의 이번 통합 빌드 성능은 미검증이다. 실제 운영 Cron 오차·독립 reader 왕복·키 복원 권한·추가비용 보증도 실운영 승인을 위한 별도 조건이다. 이번 CI는 공개 Beta 또는 운영 Racing의 시작을 승인하지 않는다.
