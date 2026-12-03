# 같은 합성 경기에서 본 로컬 HUD와 웹 Premiere

각 이미지의 왼쪽은 [v0.14 로컬 프로토타입](https://github.com/darkkyoung/Holocron/tree/107708715afc21e71a1dfb2f9bacc8c6d6fe826b/prototypes/galactic-racing-v2), 오른쪽은 이 후보의 실제 Worker 빌드에서 관리자 세션으로 연 화면이다. 합성 경기 한 건의 기록 해시를 대조한 뒤 양쪽 플레이어로 재생했다. 화면은 Linux Chromium과 SwiftShader에서 캡처했다. 데스크톱 뷰포트는 1280 × 800, 모바일은 390 × 844다. 실기기 성능은 미측정이다.

| 단계 | 실제 화면 및 확인 지점 |
| --- | --- |
| 예선 R1 | [라운드, 공개된 유효 기록 및 타이밍 타워](screens/qualifying.webp) · 예선 시작 후 48.5초 |
| 본경기 | [순위, LAP, GAP, 미니맵](screens/race.webp) · 출발 후 1분 10초 |
| 궁극기 | [GOLD 발동 선수 및 카메라](screens/ultimate.webp) · 출발 후 5분 28.5초 |
| 종료 | [로컬 시상식 종료와 웹 FINAL 분류](screens/final.webp) · 공식 최종 기록 공개 이후 |
| Replay | [본경기 시작 18초에서 멈춘 두 플레이어](screens/replay.webp) · 웹 경과 시계와 다시보기 위치 구분 |
| 전체화면 | [전체화면과 큰 HUD](screens/fullscreen.webp) · 브라우저의 전체화면 버튼과 HUD 크기 선택을 사용 |
| 모바일 | [390픽셀 화면에서의 코스와 순위 표시](screens/mobile.webp) · 본경기 시작 후 1분 10초 |

로컬판과 웹은 각자의 자동 카메라를 사용한다. 두 카메라가 같은 장면을 다르게 잡을 수 있다. 원본의 정지·탐색 컨트롤은 오프라인 다시보기 기능이다. 웹 LIVE 화면은 해당 조작을 제공하지 않는다. 웹의 위 시각은 실제 표시 프레임 목표이며, Worker 시험 시계에는 공개 프레임 버퍼 3초를 더했다.

## 재현

1. 원본 커밋의 별도 작업 디렉터리에서 의존성을 설치한 뒤 `node scripts/racing/serve-watch-v14.mjs --build-only`로 로컬 관람 파일을 생성한다. 생성된 `out/galactic-racing-phase2-v14`의 절대 경로를 `RACING_ORIGINAL_DIST`에 지정한다.
2. 후보에서 기존 [합성 pack 준비 도구](../../../scripts/prepare-manual-premiere.mjs)로 2090-01-02 경기 한 건을 격리 디렉터리에 준비한다. 유효 예선 기록과 GOLD 또는 HYPER가 있는 합성 fixture를 사용한다. 운영 pack은 입력할 수 없다. 기존 CI와 같이 `HOLOCRON_MANUAL_PACK`과 `HOLOCRON_MANUAL_SHA256`을 지정하고 `pnpm build`를 실행한다.
3. Chromium 실행 경로가 별도라면 `RACING_CHROME`에 지정한다. 후보 작업 디렉터리에서 아래 두 명령을 실행한다. 마지막 인자는 PNG 출력 디렉터리다. 이 비교의 합성 pack SHA-256은 `e29743377317e7c6997bdde244cc82c7e73ea42a4397d9262bd24677f26aca90`이다. 다른 합성 경기를 사용하면 순위와 이벤트 시각이 달라진다.

```sh
node --import ./scripts/sites-env.mjs scripts/racing/hud-capture.mjs reference "$FIXTURE_DIR" "$CAPTURE_DIR"
node --import ./scripts/sites-env.mjs scripts/racing/hud-capture.mjs candidate "$FIXTURE_DIR" "$CAPTURE_DIR"
```
