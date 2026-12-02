# Phase 6-C · 관리자 수동 Premiere

**게시 후보.** 본체 운영은 Sites v100 / 환경 revision 66이다. 관리자 시험 방송 1경기의 편성을 2026-12-03 20:00 예선, 20:58 프리쇼, 21:00 본경기(KST)로 잡았다. 배포 승인 전에는 운영 관람 주소가 활성화되지 않는다. 승인 이후 방송 시간이 지났으면 봉인된 경기의 다시보기가 열린다. 임의로 방송 시계를 되돌리거나 재추첨하지 않는다.

| 운영 방식 | 기록과 시각 | 운영 영향 |
| --- | --- | --- |
| **수동 Premiere** | 로컬에서 별도 합성 시드로 v0.14 예선·8명·10랩 본경기를 생성한다. 기존 projector로 250ms 엔진 tick별 공개 장면과 시상을 만든 뒤 같은 장면은 생략한다. 시각·최종 표시·레이서·블록을 하나의 SHA-256으로 고정한다. Worker는 요청 시 서버 시각 이하의 마지막 장면 하나만 보낸다. | 본체의 기존 관리자 세션만 사용한다. 경기 전용 DB·버킷·키·Cron·외부 계정 및 추가 상품이 필요 없다. 관리자 편성은 읽기 전용이다. |
| 본체 D1 | 열린 DB 하나에 원본·프레임을 넣으면 데이터 쓰기와 백업 범위의 변화가 생긴다. | 본체 0000~0020과 v10 exporter 보존을 위해 선택하지 않았다. |
| Sites R2 | 비공개 객체의 교체가 코드 배포와 독립적이다. | 현 manifest의 빈 R2에 새 할당과 객체 권한·비용 확인이 필요하다. 첫 시험은 서버 전용 패키지로 진행한다. |
| 자동 strict / Premiere | #20의 생성기·reader·서명 입력·영속 FINAL과 공식 시즌 기록을 유지한다. | 수동 입력 없이 빌드하면 기존 경로를 그대로 쓴다. Cloudflare 유료 생성기 등 자동 운영은 별도 후속안이다. [6-B 조사](PHASE_6B_HOSTED_ALPHA.md) |

수동 모드는 서버 시계로 FINAL과 다시보기 허용 시점을 계산한다. 시즌 DB에 FINAL을 커밋하거나 공식 순위·경제 보상을 정산하지 않는다. 같은 버전의 재접속·인스턴스 재시작은 같은 패키지를 읽는다. 다음 배포에서 예전 팩을 빼면 해당 시험의 다시보기도 종료된다.

## 봉인 및 빌드

Node 22.13 이상, 잠금 파일의 pnpm을 사용한다. 새 출력 디렉터리는 체크아웃 외부에 둔다. 아래 첫 명령은 각각 별개의 합성 예선·본경기 시드를 만든다. 이미 봉인한 경기의 재현에는 두 번째 명령을 사용한다.

```sh
pnpm install --frozen-lockfile
node scripts/prepare-manual-premiere.mjs 2026-12-03 1 /private/dec03
node scripts/prepare-manual-premiere.mjs --rebuild /private/dec03/recipe.json /private/dec03-check
cmp /private/dec03/pack.json /private/dec03-check/pack.json
export HOLOCRON_MANUAL_PACK=/private/dec03/pack.json
export HOLOCRON_MANUAL_SHA256="$(cat /private/dec03/pack.sha256)"
pnpm build
node --import ./scripts/sites-env.mjs scripts/test-manual-premiere.mjs
node --import ./scripts/sites-env.mjs scripts/test-core-4d-packaged.mjs
```

GUI가 있는 PC에서는 Chromium 설치 후 위 시험 명령 끝에 `--inspect-replay`를 추가한다. 로컬 관리자 브라우저가 본경기 18초에서 멈추면 재생, 카메라와 다시보기 위치를 직접 조작할 수 있다. 테스트 주소는 해당 브라우저 안에서만 동작한다. Enter로 종료한다. 운영에서는 승인 후 관리자 로그인 → 레이싱 시즌 운영 → 시험 경기 관람으로 진입한다.

출력의 recipe에는 재현용 시드가 들어간다. 운영 패키지에는 recipe를 넣지 않는다. pack은 장면 블록과 경기 원본의 검증용 hash를 담고, 현재 날짜에 대응하는 절대 시각으로 고정된다. 1~7일, 하루 1경기, 입력 최대 6 MiB다. 빌드 때 승인된 pack digest를 대조하고 RSC 서버 모듈에만 포함한다. 서버는 한 번에 최대 32개의 변경 장면을 압축 해제하며 마지막 블록을 재사용한다. 공개 배포용 정적 파일은 dist/client다. 서버 번들 및 개인 게시 패키지는 원본에 준하는 비공개 자료로 취급한다. GitHub CI는 별도의 일회용 합성 경기만 만들고 pack·recipe·dist를 업로드하지 않는다.

## 검증과 승인

- 12/03용 1경기 pack은 710,173바이트이며 SHA-256은 `53794fbd4f78dec91fec795b5a040f3f0eb6217f3c9a445ca3256942431377d0`이다. 같은 recipe를 재실행해 파일 전체가 일치했다. 별도 7경기 pack은 4,865,988바이트였다.
- 실제 사이트용 빌드를 격리 workerd에서 실행했다. 합성 세션 및 통제한 서버 시각으로 20:00 이전 대기, 예선·프리쇼·본경기·포디엄·FINAL, 종료 전 Seek 거부, FINAL 이후 재생·일시정지·Seek를 관측했다. 390px Chromium/SwiftShader에서 8명과 첫 WebGL 프레임, 카메라 변경, 재접속과 로그아웃을 확인했다. 실물 모바일·GPU·hosted CPU·CDN은 미측정이다.
- 공개 정적 파일 전체, 관리자·익명 HTML/RSC/prefetch, 공개 경로에서 블록 표식과 내부 hash를 검사했다. 직접 관람 API는 일반 방문자를 차단한다. 조회 시각을 지정하는 URL은 거부한다. 모든 응답은 private/no-store다. 개별 경기의 DNF·궁극기·특별 DSQ는 추첨 결과에 따른다. 별도 특수경기 회귀가 그 연출과 공개 경계를 다룬다.
- 합성 D1에서 뉴스, 회원·퀴즈 보상 중복 방지, Wallet/Ledger, AI OFF, 관리자 v10/16 백업 및 외부 호출 0건을 확인했다. [자동 후보와 이전 회귀](PHASE_6A_RACING_QA.md)
- 별도 승인 대상은 최종 PR SHA와 위 pack digest로 만든 **관리자 시험 방송 패키지의 기존 Sites 1회 게시**다. 승인 시 직전 백업·환경·동결본 digest를 확인하고 게시 후 일반 COMING SOON, 관리자 `/admin/racing` 편성표와 `/racing` 관람 및 본체 데이터를 대조한다. 문제 발생 시 승인된 v100 코드 원복을 검토한다. 외부 연결·신규 Secret·운영 DDL·Cron·공개 Beta는 필요하지 않다.
