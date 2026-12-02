# Phase 5-A 관리자 System Diagnostics

운영 중인 본체는 [PR #12](https://github.com/darkkyoung/Holocron/pull/12)의 Sites v98, 환경 revision 66이다. [운영 게시·백업 감사](PHASE_5A_CONTROLLED_RELEASE.md)에 서비스 점검과 데이터 대조가 있다. 이 변경은 다음 게시 승인을 기다리는 격리 구현이다.

## 사용 방법

관리자 홈의 **시스템 진단 → 수동 진단 실행**을 선택한다. 같은 출처의 POST 요청마다 서버가 서명된 관리자 세션을 검증한다. GET 방문과 링크 미리보기는 점검을 실행하지 않는다. 데이터와 로그를 수정하는 기능은 없다. 복사와 JSON 다운로드는 화면에 표시된 동일한 보고서를 사용한다.

| 항목 | 근거와 한계 |
| --- | --- |
| DB · 스키마 | D1 연결을 조회한 뒤 v10 백업 정의 16개 테이블의 필수 열 전체를 빈 결과 쿼리로 확인한다. 타입·인덱스·트리거와 실제 설치 Journal·pending은 외부 감사 대상이다. |
| Credit | 단일 쿼리에서 순번·효과 누계·결과 잔액·지갑 버전과 합계·지갑/주인의 연결·환불 원거래 연결을 확인한다. 회원 ID와 원장 행은 반환하지 않는다. 전체 복원 계약 검증은 별도 백업 validate/plan으로 수행한다. |
| 뉴스 수집 | 기존 소스별 수집 기록과 활성 설정을 읽어 위험·주의·미관측을 식별한다. 소스를 다시 수집하지 않는다. |
| 인증 · API | 검증된 관리자 요청이 API에 도착했는지와 회원 인증 설정의 존재·세션 키 최소 길이를 구분한다. 외부 OAuth 왕복과 모든 API의 가용성은 관측 범위 밖이다. |
| AI · Racing | 승인 플래그와 AI 활성화 요청을 함께 평가한다. 본체의 Racing 공개 상태는 COMING SOON이다. 두 기능은 정상적인 비활성 상태로 표시한다. 실제 AI 호출 0건. |
| 빌드 · 호스팅 | Git이 있는 빌드에서 전체 SHA를 주입하며 관측할 수 없으면 UNKNOWN이다. Sites 게시 이벤트, Worker 시작 전 실패, 실행 중인 전체 플랫폼 상태는 외부 Sites 배포 로그로 확인한다. |

각 결과는 시각(UTC ISO), severity, 고정 error code, module, 새 request ID, 관측 가능한 build SHA, 관측된 원인, 영향 범위와 권장 조치를 포함한다. 브라우저는 시각을 KST로 표시한다. 서버는 고정된 코드 목록에서 보고서를 생성한다. 예외 메시지·URL·쿼리 파라미터·요청 본문·쿠키·토큰·원본 DB 행 또는 수집기의 원본 오류 문자열을 응답에 복사하지 않는다. 수동 점검에서 발견된 주의·오류만 기존 Worker 콘솔에 정제된 이벤트로 남긴다. 전용 로그 테이블과 migration 추가는 0건이다.

## 검증

- TypeScript, 프로젝트 ESLint, 빌드와 migration 입력 파일 대조를 실행했다. 기존 ESLint 경고 2개는 이전 파일에서 발생했다.
- 정상 0020의 합성 D1에서 빌드된 Worker의 진단 페이지와 API를 실행했다. 인증 누락/위조는 401, 관리자 GET은 405, 다른 Origin의 POST는 403이었다. 성공 응답은 private/no-store였으며 설정·원장·지갑의 전후 행이 동일했다.
- 격리 DB 지갑 잔액을 바꾸어 실제 정합성 SQL이 불일치를 감지하는지 검증했다. DB 읽기·스키마 실패, 수집 경고, 인증 설정 누락과 AI 정책 불일치를 합성 입력으로 주입했다. 오류 원문에 넣은 canary는 보고서에 포함되지 않았다.
- Chromium에서 수동 실행, 복사한 JSON과 내려받은 JSON을 서버 보고서와 대조했다. 가입·퀴즈·Credit·관리자 백업과 무료 AI 회귀, 360~1440px 뉴스 UI 13개 시나리오를 격리 환경에서 실행했다. 운영 데이터, 실제 OAuth 및 AI 호출은 사용하지 않았다.

[진단 PR의 CI](https://github.com/darkkyoung/Holocron/actions/workflows/core-release-4c.yml) · [동결 후보 CI](https://github.com/darkkyoung/Holocron/actions/runs/46790934411)
