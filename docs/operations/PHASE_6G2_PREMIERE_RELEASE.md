# Phase 6-G.2 · 관리자 구간 Premiere 운영 반영

2026-12-03 13:09:13 KST에 기존 Sites에 PR #26을 1회 게시했다. 운영 v104와 환경 revision 66, 성공 배포 이벤트 `appgdep_6b10eb59e03c8191b81419c9670a36fd`를 확인했다. 본체의 공개 범위와 Racing 관리자 전용 범위를 유지했다. 20:00 예선·20:58 프리쇼·21:00 본경기 KST 전에 게시했고 배포 후 편성 revision 0을 확인했다. PR #25의 별도 게시와 운영 시각·편성 변경은 0회다. [관리자 편성](https://holocron.kr/admin/racing) · [정규 관람](https://holocron.kr/racing)

## 배포 입력

| 항목 | 확인값 |
|---|---|
| 승인 코드 | [PR #26](https://github.com/darkkyoung/Holocron/pull/26) `09d0da9aca9440569c8fda22179082b98f9e96e5`, [CI 47030963569 통과](https://github.com/darkkyoung/Holocron/actions/runs/47030963569) |
| Sites 코드 | `42365e61dac0ed4404d6a64d578ea52d54c5c079`. GitHub HEAD와 source tree `b136cfca6333c4e48c8294f519d2aaea151a0747` 일치 |
| 12/03 원본 pack | `53794fbd4f78dec91fec795b5a040f3f0eb6217f3c9a445ca3256942431377d0`. 기존 보관본을 사용했다. 서버 번들의 압축 블록 81개 일치, 클라이언트 파일 83개에서 일치 블록 0개 |
| 공식 패키지 | SHA-256 `dcbd9a143c327ad882d6c7940eacf7c9803d6b17ea9df225d229b54d22fce065`. 357개 경로와 파일 대조 완료. hosting manifest 마지막 LF만 추가됨 |
| DB 및 배포 설정 | 이전 운영 소스와 0000~0020, migration journal 입력 파일, hosting 설정 동일. 운영 시크릿·Cron·DB 설정 변경 0회. 실제 설치 Journal·DDL·pending은 이전 수용 범위대로 UNKNOWN |

## 관람 및 검증

운영 관리자가 편성에서 **예선 → 봉인 경기 시험 재생**을 선택했다. 라이브 화면의 두 시계, 3D WebGL, 8개 HUD 행, 자동 추적 대상 및 카메라 변경을 확인했다. LIVE 일시정지·Seek·배속 UI는 표시되지 않았다. 시상식 단일 시험에서 입장·3위 입장·시상식을 거쳐 7:15의 FINAL 8행과 구간 종료 안내를 확인했다. 이 시험에는 Replay 조작이 표시되지 않았다. 같은 예선 브라우저를 다시 불러오자 표시 시각이 −59:11에서 −59:08로 진행했다. **관리자 성능 진단 → 성능 진단 복사**에서 복사 완료 상태가 나타났다.

실제 경기의 전체 LIVE→FINAL은 방송 전이라 미관측이다. FINAL Replay·미래 프레임 컷오프·단계별 이벤트와 HUD의 동기화의 세부 경계는 통과한 합성 패키지 CI로 확인했다. 실물 GPU·모바일 성능 및 실제 운영 처리 용량은 미측정이다. 소유자가 같은 선수·후방 시점·해상도에서 예선 주행이 시작된 뒤 5초 이상 관람하고 진단을 복사하면 렌더러, FPS, 프레임 시간, 요청 간격, 보간, 표시 지연을 대조할 수 있다. [관리자 관람](https://holocron.kr/admin/racing) · [세 버전 실험과 원자료](PHASE_6G1_STREAM_BENCHMARK.md)

비로그인 HTTP 확인에서 홈·작품·퀴즈·Credit·AI 페이지는 200을 반환했다. Racing 화면은 COMING SOON을 표시했고 LIVE·Replay API는 403, 관리자 시험 API는 401이었다. 비관리자 역할 회귀는 CI에서 격리된 세션과 쿠키를 사용해 확인했다.

## 백업 및 정합성

게시 직전 13:05:03 KST v10/0020 백업은 16개 데이터셋·3,769행, Wallet 246개·Ledger 766건이다. validate 및 쓰기 없는 복원 plan을 통과했다. 백업 SHA-256은 `725adfd50efd5e3dc7f19b10b5009c6b04d7136e3f604d531841ab7b4f735959`다.

13:11:27 KST 사후 백업도 v10/0020 validate 및 plan을 통과했다. 16개 데이터셋·3,859행, Wallet 259개·Ledger 806건이고 SHA-256은 `5ac8fecf719a79e596929304a55a23e0d16d3828f3b26d8adb57aa948af64605`다. 16개 데이터셋을 기본 키로 대조해 삭제 0건, 새 행 90건(분석 세션 24·principal 13·Wallet 13·보상 원장 40)을 확인했다. 기존 행의 변경은 Wallet 1개의 잔액·버전·갱신 시각이었다. 기존 원장 766건 전체 보존을 확인했고 모든 지갑의 잔액 및 버전 변화는 추가 보상 원장과 일치했다.

## Git 자격증명 기록

6-G.1에는 Sites 소스용 단기 자격증명이 1건 발급됐다. 해당 자격증명으로 Sites Git 작업을 수행하지 않았고 자동 게시 승인도 없었다. 당시 자격증명의 만료 시각이나 서버측 폐기 여부를 조회할 수 있는 이력 API는 확인되지 않았다. 6-G.2에는 공식 Sites 소스 확인·push에 새 단기 자격증명 1건을 사용했다. 응답의 만료 시각은 12/03 13:14:01 KST로 응답에 명시됐다. 자동 push 게시 권한은 발급되지 않았다. 서버에서 별도 폐기 처리를 했는지는 확인할 수 없다. 자격증명 본문과 접근 헤더는 기록에서 제외했다.

[ADR 0001](../architecture/adr/0001-client-side-racing-premiere.md) · [Galactic Racing 설계 사례](../case-studies/racing-premiere.md)
