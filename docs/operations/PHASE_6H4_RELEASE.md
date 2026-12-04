# Phase 6-H.4 · 관리자 Racing 통합 게시

2026-12-04 11:37:18 KST, v104에서 v105로 1회 게시했다. Sites 배포 이벤트 `appgdep_6b122750407081918f47c64a3a2c7701`의 상태는 succeeded, 환경 revision은 66이다. 공개 본체와 관리자 전용 Racing Alpha의 접근 정책을 유지했다.

## 배포 입력

| 항목 | 직접 확인한 값 |
|---|---|
| 승인 후보 | [PR #30](https://github.com/darkkyoung/Holocron/pull/30) · `4d5abc7131f14e50c24f47b4c5d61b18172a3471` · [CI 47249068668](https://github.com/darkkyoung/Holocron/actions/runs/47249068668) 성공 |
| Sites 소스 | `d09752f23bae425d9ac4f0d54c9218b2e6a6d82d` · 후보와 소스 트리 `c2c488d77463817ef5d8702181656ad259e64c2a` 일치 |
| 원본 | 소유자 복구 ZIP의 12/03 v1 pack 710,173 B · SHA-256 `53794fbd4f78dec91fec795b5a040f3f0eb6217f3c9a445ca3256942431377d0` · 서버 번들에 압축 블록 81개 일치, 공개 정적 파일 83개에서 일치 블록 0개 |
| 배포 패키지 | SHA-256 `2d90c9ad02baf28c3e2c1d190c1937b5822ac59cf9a84becbafd33ee7bca6f73` · 전체 파일 357개 대조, manifest 마지막 LF 하나 차이 |
| 호환성 | v104 소스의 hosting 입력, 0000~0020 및 journal 파일, Credit·백업 모듈 일치 |
| 편성 | 보관한 revision 0 JSON과 원본의 단일 경기 일치. 운영 settings 전체 키 조회에서 해당 pack 편성 override 없음. 서버 기본 편성은 12/03 20:00·20:58·21:00 KST, 본경기 +435.25초에 FINAL. 다음 날 게시 |

## 실제 관람

[관리자 편성](https://holocron.kr/admin/racing)에서 12/03 경기의 시험 구간을 선택하고 **봉인 경기 시험 재생**을 누른다. 시험은 예선·프리쇼·본경기·시상식 중 선택한 구간부터 시작한다. 정규 일정 저장이나 취소는 필요 없다. LIVE 중에는 HUD, 선수, 시점, 전체화면을 바꿀 수 있다. 타임라인·배속·일시정지는 종료된 경기의 Replay에서 사용한다. [완료 경기](https://holocron.kr/racing?race=manual%3A2026-12-03)에서 예선·본경기·시상식 다시보기를 선택한다.

**관리자 성능 진단 → 성능 진단 복사**를 누르면 렌더러·해상도·FPS·프레임 시간·요청 지연을 함께 남길 수 있다. 복사 권한이 차단되면 나타나는 텍스트를 직접 복사한다. 비교할 때 기기·단계·선수·시점·그래픽 품질을 함께 기록한다.

비로그인 운영 브라우저에서 뉴스 홈의 기사·검색 UI와 Racing의 COMING SOON을 확인했다. 직접 LIVE·Replay 요청도 COMING_SOON만 반환했다. 정규 방송 전체의 실제 관람 및 실물 PC·모바일 성능은 미측정이다. [CI의 1088×612 SwiftShader 수동 시점](https://github.com/darkkyoung/Holocron/actions/runs/47249068668/job/144759783102)은 2초 구간 10.00 FPS였다. [832×468 GOLD 고정 조건 비교](PHASE_6H3_PLAYER.md)의 후보 두 회는 각각 30.0 FPS였다. 해상도·장면·표본 시간이 달라 두 수치로 실기기 성능이나 해상도의 단독 효과를 판정할 수 없다.

## 데이터 비교

12/03 13:11 KST 보관한 v10/0020 백업의 SHA-256은 `5ac8fecf719a79e596929304a55a23e0d16d3828f3b26d8adb57aa948af64605`이다. 원본 파일로 validate 및 쓰기 없는 plan을 재확인했다. 당시 16개 데이터셋 3,859행, Wallet 259개, Ledger 806건이다.

12/04 게시 직전·직후 공식 Sites 읽기 전용 조회에서 Wallet은 264 → 264개, Ledger는 823 → 824건이었다. 기존 원장 823건은 모든 필드가 일치했고 기존 지갑 삭제는 0건이었다. 지갑 1개의 잔액·버전 변화는 신규 보상 +1 한 건과 일치했다. 사후 첫 페이지 조회에서는 중복 키를 감지해 그 표본을 폐기했다. 후속 조회에서 두 테이블 모두 기본 키 중복 0건을 확인한 뒤 대조했다. 이는 시점별 조회이며 전체 DB의 일관 백업을 대체하지 않는다.

게시 직후 관리자 브라우저는 로그인 화면이었다. 운영 인증 후 완료 경기 Replay·각 시험 구간·컨트롤과 새 전체 백업을 확인할 때까지 해당 항목은 미검증이다.

## 기존 경기와 v2 시험 경로

| 영역 | 12/03 v1에서 관람 가능 | v2 기록이 있어야 하는 연출 |
|---|---|---|
| 예선 | 오프닝, 라운드, 선수 추적, 누적 기록·최종 그리드 | 개별 시도 유효·무효와 실제 라운드별 결과 |
| 프리쇼·본경기 | 그리드, 마지막 5초 스타트 라이트, 랩·GAP, 기록된 궁극기·완주 | 감독 cue에 따른 서킷·지름길·선수 소개, 세부 카메라 컷·DNF 카드 |
| 시상식 | 공개 순서에 따른 입상·축하·FINAL, 기록에 있는 경우에만 특별 판정·재시상 | 시상 사이클 기준 입장 애니메이션의 정확한 동기화 |

지금 전체 v2 연출을 보려면 별도 로컬 체크아웃에 [6-H.2 합성 경기](PHASE_6H2_PRESENTATION.md)를 사용한다. 체크아웃 외부의 합성 v2 pack과 그 SHA를 `HOLOCRON_MANUAL_PACK`, `HOLOCRON_MANUAL_SHA256`으로 지정해 `pnpm build`한 뒤 `node --import ./scripts/sites-env.mjs scripts/test-manual-premiere.mjs --inspect-replay`를 실행한다. 예선 LIVE는 `--inspect-live`를 사용한다. 테스트 서버의 관리자 세션·합성 시각은 로컬에서만 적용된다. 향후 hosted v2 시험은 별도 승인이 필요하다. 단일 pack 교체는 기존 Replay와 packId별 편성 namespace에 영향을 주므로, 운영 검토 시 기존 12/03 입력·Replay·revision 보존을 먼저 입증해야 한다.

[기존 운영 근거](PHASE_6G2_PREMIERE_RELEASE.md) · [방송 ADR](../architecture/adr/0001-client-side-racing-premiere.md) · [사례 연구](../case-studies/racing-premiere.md)
