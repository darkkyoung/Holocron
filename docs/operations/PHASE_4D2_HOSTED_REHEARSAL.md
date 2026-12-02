# Phase 4-D.2 · 독립 Sites 리허설 사전 확인

2026-12-02 KST. **실행 승인은 접수했다. 운영 DB 비공유와 계정별 추가 지출 0원을 확인할 수 없어 사이트 생성 전에 중단했다.** 신규 사이트 0개, 신규 D1 0개, 게시 시도 **0/3회**. 호스팅 실험에서 얻은 배포 이벤트, 기능 결과, 재지정 패키지 해시는 없다.

## 승인 및 사전 확인

| 항목 | 직접 확인한 값과 범위 |
| --- | --- |
| 승인 범위 | 새 소유자 전용 사이트 1개와 전용 D1 1개, 합성 데이터, 추가 지출 0원. v97 게시 → #12 게시 → 안전한 경우에만 저장 v97 원복. 이번 지시로 DDL·Journal을 볼 수 없는 **부분 리허설도 승인됨**. |
| 계정과 권한 | 현재 소유자 목록을 읽은 결과 운영 HOLOCRON 1개. 해당 사이트는 owner / public / active. 최신 저장 v97의 publish 성공, 환경 revision 66, 배포와 저장 버전 ID 일치. 이 소유권만으로 새 대상의 리소스 할당과 사용 한도를 판단할 수 없다. |
| 호스팅 요금 | 공식 사용·비용 안내상 2027-01-31까지 호스팅 무료, Plus·Pro·Business의 월 포함량 초과분 과금은 2027-02-01 시작 예정. 구축·편집에는 Codex 사용량이 적용된다. 공식 계정 사용량 화면은 로그인으로 이동해 실제 잔여량과 추가 사용 과금 상태를 확인하지 못했다. 비공개 사이트를 무료 기간 이후에도 보관할 경우의 적용 조건도 확인이 필요하다. [Sites 요금](https://learn.chatgpt.com/docs/sites/usage-and-cost) · [계정별 사용량 확인 방법](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan) |
| D1 격리 | Sites는 프로젝트의 논리 바인딩으로 저장소를 준비한다. 공식 소스 복제 경로는 새 프로젝트 ID를 부여하고 기존 DB 행과 Secret을 복제하지 않는다. 후보의 manifest에는 논리명 DB, 패키지 Wrangler 설정에는 로컬 placeholder만 있다. 공개 자료와 읽기 전용 인터페이스에서 신규 D1과 운영 D1이 서로 다른 대상으로 지정된다는 명시적 할당 증거나 사전 보증은 확보하지 못했다. 데이터 미복제와 실제 바인딩 대상 확인을 구분했다. [Sites 저장소](https://learn.chatgpt.com/docs/sites/data-and-connections) |
| 중단 위치 | 생성·저장·게시·원복을 호출하기 전. 운영 데이터를 읽어 테스트로 옮기거나 시험 쓰기로 격리를 탐지하지 않았다. 소유자 재승인 및 운영 Journal은 이번 중단 사유에 해당하지 않는다. |

## 동결 입력과 도메인 검사

- 원격 재조회 시 [#12](https://github.com/darkkyoung/Holocron/pull/12) `98dd02a792f36c05902363660af5992bdbc438ad`, [#14](https://github.com/darkkyoung/Holocron/pull/14) `63b6bc6bc401a4c6cf4a16b9457b13c7f40ac826`, main `93646c066aaf8a33f1a7c062f8404dd7cd7b211e`. 착수 시 후속 PR 없음.
- 운영 v97 소스 `cc68ffbaaf93c0edc89e888093f1b90faee0acfa`와 canonical 기준 `8c9caa20f6da2fa031612aea65fa0d4c6bd89793`의 전체 Git tree가 `e2cbfb110d07dfee324e65981145521fb53d103d`로 동일하다. 공식 v97 저장 archive digest는 `b334b6770d3626da6a46ac0493145da5a7b025afbdc6b9ac95be65a358254c3b`다(플랫폼 메타데이터).
- [후보 아티팩트 15561267905](https://github.com/darkkyoung/Holocron/actions/runs/46790934411/artifacts/15561267905)의 보관 ZIP SHA-256 `0179ddd85c6bc7bdf7b7584e16b8943d5adea4fd9673165a3d0cb2f27ba38611`. ZIP의 COMMIT, SHA256SUMS 및 내부 tar를 다시 대조했다. tar SHA-256 `f9ff1e29371bb1f7046f6d700d0d82192a6210c7d9ddbb97d099d40235863bb1`. tar 일반 파일 325개가 추출본과 바이트 단위로 동일했다. v97과 #12의 소스 drizzle 전체와 hosting manifest 차이 0.
- 운영 **project ID**가 포함된 파일은 `.openai/hosting.json` 하나. 나머지 324개는 경로 순으로 UTF-8 경로, NUL, 파일별 SHA-256 원시 바이트를 이어 다시 SHA-256을 계산했다. 결과 `de94a4825fadff7acf025d53e66f8fc97153da5f3566b5545adfcedf0c7266fe`. 목적지 생성 후 원본과 실제 파일을 비교하는 [검사 도구](../../scripts/verify-core-4d2-package.py)를 추가했다. 임시 합성 사본에서는 project ID만 교체하면 통과하고 Worker 1바이트 변경, D1 이름 변경, 운영 ID 지정은 각각 거부했다. 합성 사본은 게시 패키지로 사용하지 않았다.
- **운영 도메인** 검사에서는 두 Worker 모두 고정 Google OAuth 콜백 `https://holocron.kr/api/auth/google/callback`이 있었다. 로그인 시작 코드는 자격 증명과 요청 origin을 확인하고, 콜백은 일치하는 URL을 요구한다. 로컬 workerd와 각 버전의 migration으로 초기화한 합성 D1, OAuth Secret 없는 테스트 origin에서 시작·콜백을 각각 호출했다. 두 버전 모두 303으로 같은 사이트 안의 `/?login=unavailable` 및 `/?login=failed`로 이동했다. 외부 요청은 버전별 0건. 운영 DB 참조 또는 실제 Google 통신이 관측된 사례는 아니다. 재개 시 외부 OAuth와 운영 도메인 연결을 계속 비활성 상태로 유지한다. [후보 OAuth 코드](https://github.com/darkkyoung/Holocron/blob/98dd02a792f36c05902363660af5992bdbc438ad/lib/identity/google/flow.ts)

원본만 검증할 때는 첫 명령을 실행한다. 두 번째 명령은 Sites가 발급한 신규 프로젝트 ID와 공식 절차로 재지정한 dist가 확보된 뒤에만 실행한다.

```sh
python3 scripts/verify-core-4d2-package.py "$ORIGINAL_RC_TAR"
python3 scripts/verify-core-4d2-package.py "$ORIGINAL_RC_TAR" --dist "$TEST_DIST" --project-id "$TEST_PROJECT_ID"
```

## 12월 4일 판단과 재개 조건

| 증거 수준 | 판단 |
| --- | --- |
| 과거 운영 직접 관측 | 같은 migration 소스로 8회 재게시 성공. 해당 전체 기간의 기존 Ledger 431건 보존. |
| 격리 실험 | 실제 SQL을 사용한 모형 7개. 정상 0020에서는 계획 0건이지만 설치 기록만 정상이고 트리거가 빠진 모형도 계획 0건이었다. 합성 D1과 세 번의 Worker 기동에서는 v97 → #12 → v97 뒤 21개 사용자 테이블 DDL·행이 보존됐다. [4-D.1 세부 결과](PHASE_4D1_ALTERNATIVE_VERIFICATION.md) |
| 이번 hosted 증거 | **미실행.** 합성 뉴스·회원·퀴즈·Wallet·Ledger 기준선, 신규 사이트 접근권한·JS/CSS·뉴스 검색·퀴즈·Credit·관리자·백업·AI OFF·Racing COMING SOON, 배포 이벤트, 실제 SQL, 전체 행 대조 및 hosted 롤백은 모두 미측정. 운영 pending migration 0도 미확인이다. |
| 권고 | **운영 v97 유지.** 과거 이력과 격리 결과는 후보 호환성을 지지한다. 이번에는 운영 또는 독립 hosted 엔진이 이 패키지를 적용한 직접 증거가 추가되지 않았다. |

**독립 리허설 재개.** 이 계정에서 게시 3회와 사이트 보관이 추가 지출 없이 가능한 조건(사용량·자동 과금 또는 비용 상한)을 확인하고, Sites가 소유자 전용 새 프로젝트의 DB를 운영과 공유하지 않도록 할당한다는 공식 보증 또는 해당 범위에 한정한 할당 증거를 확보한다. 두 조건 충족 시 기존 승인으로 진행한다. 목적지 ID만 바뀐 후보를 대조하고 원본·목적지 해시를 따로 기록한다. 실제 회원·Google 로그인 없이 사용할 수 있는 합성 계정 입력 경로만 사용한다. 비공개 대상에서 지원되는 범위로 이벤트·관측 가능한 전체 행·백업·지갑·원장·기능을 비교한다. DDL·설치 Journal·실행 SQL을 볼 수 없으면 그 항목만 미확인으로 남긴다. 예상 밖의 차이·권한 문제·migration 오류가 발생하면 자동 재시도 없이 중단한다.

**운영 배포 판단.** 정확한 #12 SHA·검증 패키지, 배포 직전 새 일관 백업, 기존 회원·Wallet·Ledger·미결 거래 기준선, v97 원복 책임자 및 중단 조건이 필요하다. 운영 pending 0의 직접 근거가 계속 없으면 비공개 시험 결과와 남은 DB 위험을 소유자가 별도로 검토해야 한다. 운영 배포 권한은 이번 승인에 들어 있지 않다. [기존 운영 결정표](PHASE_4D_FINAL_ACCEPTANCE.md)
