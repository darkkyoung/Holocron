# Phase 4-D.2 · 독립 Sites 리허설 사전 확인

2026-12-02 KST. **소유자 전용 신규 테스트 사이트 1개를 생성하고 v97을 저장했다. 저장 후에도 새 프로젝트에 할당된 D1을 확인할 수 없어 첫 게시 전에 중단했다. 게시 시도 0/3회.** 승인 범위에 포함된 사용량 소비는 허용된다. 추가 결제·유료 Credit 구매·자동충전을 요청하거나 설정하지 않았다.

## 실제 진행과 중단 지점

| 단계 | 공식 조회·실행 결과 |
| --- | --- |
| 운영 식별 | 기존 사이트는 owner / public / active. 저장 v97과 성공한 publish의 버전 ID 일치, 환경 revision 66. 운영 사이트·DB·도메인·Secret·Cron 변경 0건. |
| 새 대상 | 신규 테스트 프로젝트 `appgprj_6b0f94b663508191b3ec63a3a077e7d8`는 운영 프로젝트와 ID가 다르다. 새 빈 사이트 1개 생성. 소유자 전용 접근 목록은 사용자 1명(role owner), 그룹 0, 별도 편집자 0. 사용자 지정 도메인 0, 환경변수·Secret 항목 0(revision 0), 연결된 자동화 0. 자동 게시를 요청하지 않았고 실제 게시 이벤트도 없다. |
| 새 Site의 D1 조회 | 등록 직후 기본 조회와 명시적 DB 조회 모두 bindings=[], selected_binding_name=null, tables=[]. 응답의 project ID는 새 대상과 일치, 생략된 바인딩·테이블 0개. 이는 이 시점에 도구가 보여 주는 바인딩이 없다는 뜻이다. 물리 D1의 생성 여부나 운영 D1과의 비공유를 확정할 수 없다. |
| v97 저장 후 재확인 | 새 사이트의 별도 소스 저장소로 v97을 준비했다. 운영 기준과 Git 전체 파일 목록·모드·blob을 대조하면 차이는 hosting manifest 한 개다. 저장 버전 **1**, source commit `435fff582e6cfd67581e919769df62e6dd548013`, archive 일반 파일 293개. 저장 후 버전 조회에서 deployment_id=null이고 사이트 live URL도 null이다. **명시적 DB 재조회도 bindings=[], 생략 0**. |
| 비용과 권한 | 소유자가 기존 요금제에 포함된 사용량 소비를 허용했다. 프로젝트 생성 및 저장이 이 계정에서 성공했고 추가 결제 절차는 없었다. 계정 사용량 화면은 로그인으로 이동해 정확한 잔여량·실제 청구액은 미확인이다. 공식 안내상 2027-01-31까지 호스팅 무료이며 구축·편집은 Codex 사용량에 포함된다. 이후 사이트 유지 비용은 당시 적용 조건을 확인한다. [소유자 지정 Sites 문서](https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites) · [호스팅 비용](https://learn.chatgpt.com/docs/sites/usage-and-cost) |
| 중단 판단 | 생성 승인은 유효하고 소유자는 DDL/Journal이 보이지 않는 부분 리허설도 허용했다. **게시 전 대상 D1 격리**는 별도 필수 조건이다. 플랫폼이 게시 중 migration을 적용할 수 있으므로 첫 게시를 D1 할당 실험으로 사용하지 않았다. 테스트 사이트는 소유자 전용·미게시로 유지했다. |

## 동결 입력과 도메인 검사

- 원격 재조회 시 [#12](https://github.com/darkkyoung/Holocron/pull/12) `98dd02a792f36c05902363660af5992bdbc438ad`, [#14](https://github.com/darkkyoung/Holocron/pull/14) `63b6bc6bc401a4c6cf4a16b9457b13c7f40ac826`, main `93646c066aaf8a33f1a7c062f8404dd7cd7b211e`. 착수 시 후속 PR 없음.
- 운영 v97 소스 `cc68ffbaaf93c0edc89e888093f1b90faee0acfa`와 canonical 기준 `8c9caa20f6da2fa031612aea65fa0d4c6bd89793`의 전체 Git tree가 `e2cbfb110d07dfee324e65981145521fb53d103d`로 동일하다. 공식 v97 저장 archive digest는 `b334b6770d3626da6a46ac0493145da5a7b025afbdc6b9ac95be65a358254c3b`다(플랫폼 메타데이터).
- [후보 아티팩트 15561267905](https://github.com/darkkyoung/Holocron/actions/runs/46790934411/artifacts/15561267905)의 보관 ZIP SHA-256 `0179ddd85c6bc7bdf7b7584e16b8943d5adea4fd9673165a3d0cb2f27ba38611`. ZIP의 COMMIT, SHA256SUMS 및 내부 tar를 다시 대조했다. tar SHA-256 `f9ff1e29371bb1f7046f6d700d0d82192a6210c7d9ddbb97d099d40235863bb1`. tar 일반 파일 325개가 추출본과 바이트 단위로 동일했다. v97과 #12의 소스 drizzle 전체와 hosting manifest 차이 0.
- 운영 **project ID**가 포함된 파일은 `.openai/hosting.json` 하나. 나머지 324개는 경로 순으로 UTF-8 경로, NUL, 파일별 SHA-256 원시 바이트를 이어 다시 SHA-256을 계산했다. 결과 `de94a4825fadff7acf025d53e66f8fc97153da5f3566b5545adfcedf0c7266fe`. 목적지 생성 후 원본과 실제 파일을 비교하는 [검사 도구](../../scripts/verify-core-4d2-package.py)를 추가했다. 임시 합성 사본에서는 project ID만 교체하면 통과하고 Worker 1바이트 변경, D1 이름 변경, 운영 ID 지정은 각각 거부했다. 합성 사본은 게시 패키지로 사용하지 않았다.
- **운영 도메인** 검사에서는 두 Worker 모두 고정 Google OAuth 콜백 `https://holocron.kr/api/auth/google/callback`이 있었다. 로그인 시작 코드는 자격 증명과 요청 origin을 확인하고, 콜백은 일치하는 URL을 요구한다. 로컬 workerd와 각 버전의 migration으로 초기화한 합성 D1, OAuth Secret 없는 테스트 origin에서 시작·콜백을 각각 호출했다. 두 버전 모두 303으로 같은 사이트 안의 `/?login=unavailable` 및 `/?login=failed`로 이동했다. 외부 요청은 버전별 0건. 운영 DB 참조 또는 실제 Google 통신이 관측된 사례는 아니다. 재개 시 외부 OAuth와 운영 도메인 연결을 계속 비활성 상태로 유지한다. [후보 OAuth 코드](https://github.com/darkkyoung/Holocron/blob/98dd02a792f36c05902363660af5992bdbc438ad/lib/identity/google/flow.ts)

**실제 목적지용 패키지**는 새 프로젝트 ID를 사용해 기존 소스와 분리된 작업공간에서 공식 Sites 프로젝트 설정·패키징 절차로 생성했다. 원본 소스·tar는 보존했다. 아래 값은 형식별로 대조한다.

| 입력 | 결과 |
| --- | --- |
| v97 테스트 패키지 | 기준 소스의 격리 빌드와 archive 내부 파일을 비교해 292개 일반 파일 바이트 동일, 나머지 manifest의 project ID만 교체. 새 사이트에 저장할 때 사용한 로컬 gzip SHA-256 `5dc8662c33b25505dc013ebbf6cd9f8673a34424a3e1a647a57982600d7bf1bc`. Sites가 저장 버전 1의 tar 메타데이터에 반환한 content_hash `cdecd89135ea4f11d4285714c4023f3a946b72da9c9ca9652c9bcf8311031f2f`. 플랫폼 tar 재다운로드 비교는 미실시. |
| #12 테스트 패키지 | 동결 산출물을 재빌드 없이 사용했다. 실제 테스트 ID를 사용한 로컬 gzip SHA-256 **`679d42f3a3143a33c7ed23cd14510855c42b49bd5d8213f74b9610b6eaab4cef`**. 최종 tar를 다시 열어 **325개 중 324개 파일 경로·바이트 동일**, 나머지 manifest의 d1·r2와 필드 목록 동일, project ID만 변경됨을 확인했다. 테스트 사이트에 #12 저장·게시 0건. |

원본만 검증할 때는 첫 명령을 실행한다. 두 번째 명령은 Sites가 발급한 신규 프로젝트 ID와 재지정한 dist를 사용한다. 두 명령 모두 실행했다.

```sh
python3 scripts/verify-core-4d2-package.py "$ORIGINAL_RC_TAR"
python3 scripts/verify-core-4d2-package.py "$ORIGINAL_RC_TAR" --dist "$TEST_DIST" --project-id "$TEST_PROJECT_ID"
```

## 12월 4일 판단과 재개 조건

| 증거 수준 | 판단 |
| --- | --- |
| 과거 운영 직접 관측 | 같은 migration 소스로 8회 재게시 성공. 해당 전체 기간의 기존 Ledger 431건 보존. |
| 격리 실험 | 실제 SQL을 사용한 모형 7개. 정상 0020에서는 계획 0건이지만 설치 기록만 정상이고 트리거가 빠진 모형도 계획 0건이었다. 합성 D1과 세 번의 Worker 기동에서는 v97 → #12 → v97 뒤 21개 사용자 테이블 DDL·행이 보존됐다. [4-D.1 세부 결과](PHASE_4D1_ALTERNATIVE_VERIFICATION.md) |
| 이번 hosted 증거 | **프로젝트 생성·비공개 권한·v97 저장·바인딩 미노출 직접 확인. 게시 이후 검증은 미실행.** 합성 뉴스·회원·퀴즈·Wallet·Ledger 기준선, 호스팅된 URL의 비소유자 접근 차단·JS/CSS·뉴스 검색·퀴즈·Credit·관리자·백업·AI OFF·Racing COMING SOON, 배포 이벤트, 실제 SQL, 전체 행 대조 및 hosted 롤백은 모두 미측정. 운영 pending migration 0도 미확인이다. |
| 권고 | **운영 v97 유지.** 과거 이력과 격리 결과는 후보 호환성을 지지한다. 이번에는 운영 또는 독립 hosted 엔진이 이 패키지를 적용한 직접 증거가 추가되지 않았다. |

**독립 리허설 재개.** 기존 비공개 프로젝트와 저장 버전 1을 재사용한다. 새 프로젝트를 더 만들 필요는 없다. 소유자가 Sites 지원에 요청할 내용은 “이 미게시 프로젝트의 DB 바인딩으로 할당된 D1이 운영 프로젝트와 독립인지, 아직 미할당이면 첫 게시 때 반드시 독립 D1을 배정한다는 점을 게시·운영 변경 없이 확인해 주세요”이다. 공식 비공유 확인이 확보되고 유료 조치가 필요하지 않으면 기존 승인 범위에서 진행한다. 실제 회원·Google 로그인 없이 사용할 수 있는 합성 계정 입력 경로만 사용한다. 비공개 대상에서 지원되는 범위로 이벤트·관측 가능한 전체 행·백업·지갑·원장·기능을 비교한다. DDL·설치 Journal·실행 SQL을 볼 수 없으면 그 항목만 미확인으로 남긴다. 예상 밖의 차이·권한 문제·migration 오류가 발생하면 자동 재시도 없이 중단한다.

**운영 배포 판단.** 정확한 #12 SHA·검증 패키지, 배포 직전 새 일관 백업, 기존 회원·Wallet·Ledger·미결 거래 기준선, v97 원복 책임자 및 중단 조건이 필요하다. 운영 pending 0의 직접 근거가 계속 없으면 비공개 시험 결과와 남은 DB 위험을 소유자가 별도로 검토해야 한다. 운영 배포 권한은 이번 승인에 들어 있지 않다. [기존 운영 결정표](PHASE_4D_FINAL_ACCEPTANCE.md)
