# HOLOCRON Roadmap

## 2026-12-04 · Phase 6-H.4 통합 운영 게시

관리자 통합 플레이어를 v105에 반영했다. 다음 검토는 소유자 PC·모바일 관람 및 독립 합성 v2 연출이다. 신규 pack 교체·공개 Beta는 각각 별도 결정한다. [운영 근거·관람 절차](operations/PHASE_6H4_RELEASE.md) · [후보 PR #30](https://github.com/darkkyoung/Holocron/pull/30) · [후보 CI](https://github.com/darkkyoung/Holocron/actions/runs/47249068668)

## 2026-12-04 · Phase 6-H.3 관람 경험

v1/v2 호환 플레이어를 격리 검토한다. 합성 주간 pack은 6 MiB 이내였고 실편성은 pack별 크기를 검증한다. 공개 Beta와 운영 반영은 별도 결정이다. [관람 절차·비교 화면·검증](operations/PHASE_6H3_PLAYER.md) · [검토 브랜치](https://github.com/darkkyoung/Holocron/tree/feat/premiere-viewing)

## 2026-12-03 · Phase 6-H.2 단계별 방송 연출

단계별 방송 연출과 v2 pack은 격리 후보로 검토한다. 소유자의 실기기 관람 및 운영 반영 결정은 후속 단계다. [기능·화면·검증](operations/PHASE_6H2_PRESENTATION.md) · [Draft PR #29](https://github.com/darkkyoung/Holocron/pull/29)

## 2026-12-03 · Phase 6-H.1 방송 HUD 복원 후보

이번 후보는 순위표·예선 기록·선수 추적·전체화면·HUD 크기 복원에 집중한다. 단계별 프리쇼와 시상식 시네마틱, 실기기 평가 및 후보의 운영 반영은 후속 단계다. [기능별 대조와 검증](operations/PHASE_6H1_HUD.md) · [기존 아키텍처 결정](architecture/adr/0001-client-side-racing-premiere.md)

## 2026-12-03 · Phase 6-G.2 관리자 Premiere v104

v104는 관리자 수동 Premiere의 구간 재생을 제공한다. 정규 실방송과 소유자 PC·모바일 관람을 먼저 관측하고 공개 Beta 범위를 판단한다. 전송 중복, 캐시 계약, 경기 메타데이터·Replay·공통 자산의 분리는 실제 규모에 맞춰 검토한다. [v104 운영 기록](operations/PHASE_6G2_PREMIERE_RELEASE.md) · [ADR 0001](architecture/adr/0001-client-side-racing-premiere.md) · [포트폴리오 사례 연구](case-studies/racing-premiere.md)

## 2026-12-03 · Phase 6-G.1 브라우저 Premiere 후보

관리자 Alpha의 다음 후보는 봉인 경기를 시청자 브라우저에서 재생한다. 실제 PC·모바일의 위치 갱신 빈도와 표시 지연, 본경기 구간 전송량, 동시 접속 시 정규 편성 조회량을 검토한 뒤 소유자가 운영 시험 여부를 결정한다. 현재 v103과 12/03 편성을 유지한다. 12/07 본체 및 12/09~11 공개 Beta는 기존 목표 일정이다. [설계·관람 방법·검증 기록](operations/PHASE_6G1_CLIENT_PREMIERE.md)

## 2026-12-02 · Phase 6-G 운영 v103 및 성능 후보

12/03 시험 방송은 v103 및 기존 편성으로 진행한다. 후보의 실제 PC·저사양 모바일 FPS, 움직임 간격, GPU 모델과 12/03 관람 피드백을 확인한 후 운영 반영을 판단한다. 본체 12/07 및 Racing Beta 12/09~11 목표는 별도로 관리한다. [배포·측정·실기기 확인법](operations/PHASE_6G_PERFORMANCE.md) · [원인 분석](operations/PHASE_6G_RENDER_PATHS.md) · [성능 Draft PR #25](https://github.com/darkkyoung/Holocron/pull/25) · [최종 HEAD 검사](https://github.com/darkkyoung/Holocron/pull/25/checks) · [운영 후보 CI](https://github.com/darkkyoung/Holocron/actions/runs/46855260825)

## 2026-12-02 · Phase 6-F 운영 v102

12/03 운영 관리자 방송 관람이 다음 단계다. 20:00 예선, 20:58 프리쇼, 21:00 본경기의 실제 전환·복귀, 모바일 터치·가독성과 물리 GPU를 관측한다. 12/07 본체와 12/09~11 Racing 공개 Beta 목표를 별도로 관리한다. 공개 경제 기능 전에는 실제 봉인 결과에 접근하는 관리자 시험과 독립 fixture를 분리한다. [운영 게시·측정 및 관리자 관람 절차](operations/PHASE_6F_RACING_BROADCAST_QA.md) · [운영 후보 CI](https://github.com/darkkyoung/Holocron/actions/runs/46850785322) · [수정 후보 Draft PR #24](https://github.com/darkkyoung/Holocron/pull/24) · [후보 HEAD 검사](https://github.com/darkkyoung/Holocron/pull/24/checks)

## 2026-12-02 · 관리자 Racing 편성 및 운영 v101

현재 운영은 v101의 관리자 시험 방송이다. 12/03 실제 관람과 기기 측정을 거쳐 Beta 여부를 결정한다. 별도 승인 대상인 Phase 6-E 후보에서 기존 봉인 경기 편성을 재배포 없이 조정하고 단계별로 시험할 수 있다. [운영 게시 증거](operations/PHASE_6D_MANUAL_ALPHA_RELEASE.md) · [후보 사용법 및 QA](operations/PHASE_6E_RACING_CONTROL.md)

소규모인 현재는 계층 저장소를 구축하지 않는다. 뉴스 서버 페이지네이션과 검색 최적화를 우선 검토한다. Racing에서는 고유 경기 ID, 엔진·자산 버전과 원본을 보존하고 메타데이터·압축 Replay·공통 그래픽 자산을 분리해 필요한 항목만 로드하는 방향이다. 저장 용량과 응답 시간을 측정한 뒤 Hot/Warm/Cold 계층 및 Racing 전용 서버·서브도메인의 필요성을 판단한다. 7일·90일은 보존 기간 예시이며 확정값이 아니다. Galactic Stock Exchange와 Minecraft/Roblox 연동은 장기 구상이다.

## Phase 6-C · 간소화 Premiere 후보

12/07 본체와 12/09~11 Racing 공개 Beta 목표를 유지한다. 다음 실운영 단계는 수동 관리자 시험 방송 후보 게시 승인과 실기기 확인이다. 자동 생성기·영속 FINAL·정규 시즌은 별도이며 기존 6-A/B 설계와 장기 경제 계획을 유지한다. [봉인·실행·검증 및 승인 범위](operations/PHASE_6C_MANUAL_PREMIERE.md) · [Draft PR #22](https://github.com/darkkyoung/Holocron/pull/22) · [최종 HEAD와 CI](https://github.com/darkkyoung/Holocron/pull/22/checks)

## Phase 6-B · Hosted Private Alpha 게시 보류

12/07 본체 출시는 v100 기준을 유지한다. Racing 12/09~11 공개 Beta 목표에는 hosted Private Alpha 검증이 선행한다. 전용 자원과 게시 승인은 접수했고, 현재 남은 일은 무과금 실행 위치와 사설 연결 확보, 실경기 방송 및 실제 GPU·모바일 확인이다. [실행 환경 비교와 재개 조건](operations/PHASE_6B_HOSTED_ALPHA.md)

[Draft PR #21](https://github.com/darkkyoung/Holocron/pull/21) · [감사 커밋 115457e의 CI 46825885138](https://github.com/darkkyoung/Holocron/actions/runs/46825885138) · [최종 HEAD와 검사](https://github.com/darkkyoung/Holocron/pull/21/checks)

## 2026-12-02 · 본체와 Racing 출시 일정

12월 7일 본체 출시 목표의 현재 운영 기준은 관리자 런타임 오류 조회를 포함한 Sites v100이다. 12월 3일 통합 QA와 12월 4일 소유자 판단에서 남은 장애를 검토한다. 기존 뉴스 소스 두 곳 경고는 별도 개선 과제다.

Racing은 [관리자 Private Alpha 후보](https://github.com/darkkyoung/Holocron/pull/20)의 격리 검증을 마치고 hosted 환경·비용·권한 승인을 기다린다. 12월 9~11일은 공개 Beta 목표 창이다. 실제 Alpha에서 서버 시각, 생성 복구, 하드웨어 GPU·모바일 성능을 검증한 뒤 공개 여부를 결정한다. 첫 Alpha·Beta의 예측·후원·주식·정산은 범위 밖이다. [승인안](operations/PHASE_6A_RACING_OPERATIONS.md) · [실행·QA](operations/PHASE_6A_RACING_QA.md)

## 장기 후보 · Galactic Stock Exchange

Racing 방송과 정규 시즌이 안정화된 뒤 팀 금고와 시각적 성장, 가상 팀 주식 발행·보유·거래에 대한 경제 모형을 검토한다. Credit 공급·회수와 Minecraft·Roblox 서버 연동은 일정이 정해지지 않은 먼 미래의 후보로 둔다. [장기 경제 구상](racing/GALACTIC_STOCK_EXCHANGE_VISION.md) · [소유자 구상 PR #18](https://github.com/darkkyoung/Holocron/pull/18)

## 2026-12-02 · Phase 4-C 본체 출시 후보

12/03 본체 통합 QA → 12/04 담당자 GO/NO-GO → 승인된 후보의 독립 배포. 12/07은 목표일이다. 워커 배포 전 설치 Journal·DDL·pending 0과 최신 복원을 확인한다. AI 활성화와 Racing Alpha/Beta/정규 시즌은 별도 일정이다. [4-C 후보·검증 및 배포 순서](operations/PHASE_4C_CORE_RC.md)

> This roadmap describes implementation order, not product priority forever. Keep each phase independently understandable and avoid combining unrelated work into one large patch.

---

# Phase 0 — Foundation and Documentation

Status: **In progress / baseline established**

Goals:

- Keep `AGENTS.md` as the engineering rules for all coding agents.
- Keep `docs/PRODUCT_SPEC.md` as the source of truth for product behavior.
- Keep this roadmap as the implementation sequence.
- Use `docs/LEGACY_MIGRATION.md` to prevent copying the architecture problems of HolocronArchive_Latest.

Definition of done:

- Product behavior is documented before major new feature work.
- Coding agents can determine what to build and what not to build without relying on chat history.

---

# Phase 1 — News Archive UX Cleanup

Status: **Complete — accepted for Phase 2 work**

Implemented: whole-card external links, real overlaid secondary cards with vertical source edges,
horizontal desktop hover fan-out, narrow-screen click/tap expansion with full-width source cards,
keyboard focus handling and Escape collapse, and dense-stack source selection. Date-only overlaps
are explicitly labeled as uncertain rather than treated as confirmed midnight timestamps.
The existing read-only topic projection preserves persisted topics and publication decisions.
Domain regression tests are available through `pnpm test:stories` (13 assertions).

Browser QA: desktop horizontal fan-out and keyboard navigation checked; 375px, 390px and 768px
frame viewports checked with 1/2/4/7-source fixtures, with no document horizontal overflow.
Source-edge click focus regression was found and fixed. See `docs/QA_PHASE1.md` for evidence and limits.

The remaining physical-device limitation is documented in `docs/QA_PHASE1.md`; by product-owner
direction it does not block Phase 2. No Phase 1 public-card behavior was changed by Phase 2.

Goal: finish the core public news experience before adding another major product area.

Tasks:

- Make the full representative news card open the original article.
- Remove redundant `원문 보기` treatment where the card itself is already clickable.
- Replace the current duplicate-coverage presentation with the agreed stacked-card UI.
- Show secondary source names vertically on narrow visible card edges.
- Expand stacked cards on desktop hover.
- Expand stacked cards on mobile tap.
- Make each expanded source card open its own original article.
- Keep the earliest confirmed article as the representative source.
- Remove / rewrite desktop-only hover instructions on mobile.
- Verify news cards on common mobile widths.

Validation:

- One-source stories remain simple.
- Multi-source stories can be understood without opening a dialog first.
- Every source remains directly reachable.
- No hover-only interaction blocks mobile users.

---

# Phase 2 — Administrator Workflow Hardening

Status: **Complete — implemented and regression-tested**

Implemented: clear administrator action labels; separate published, administrator-excluded and
review states; persisted `topic_override` and `status_override` decisions; thin API routing with
domain/service/persistence modules; and removal of the collector's broad update of existing rows.
New editorial review items and AI processing failures enter review with a visible reason. Existing
manual exclusions are promoted to explicit status overrides by migration, while legacy automatic
editorial exclusions are reclassified as review.

Validation: `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`, `pnpm test:stories`, and
`pnpm test:admin-overrides`. Override regression coverage includes manual merge, split, exclude,
restore, automatic-decision precedence and the earliest-article representative rule.

Goal: make automatic processing safely correctable by the owner.

Tasks:

- Rename admin actions for clarity:
  - `같은 주제로 묶기`
  - `주제 묶음 해제`
  - `뉴스에서 제외`
  - `복구`
- Preserve administrator merge / split decisions across later collection runs.
- Preserve administrator exclude / restore decisions across later collection runs.
- Add persistent manual-override state to the data model if needed.
- Ensure automatic topic matching never silently overwrites an explicit administrator decision.
- Improve separation between:
  - published,
  - excluded,
  - review / processing issues.
- Show useful reasons for non-public articles.

Validation:

- A manually split story does not automatically re-merge later without an explicit policy change.
- A manually excluded article stays excluded after refresh.
- Restored content remains recoverable and understandable.

---

# Phase 3 — Collection Pipeline Reliability

Status: **Complete — production verified**

Implemented: independent seven-source adapters (StarWars.com HTML index, five RSS/Atom-capable
feeds, and the Forbes news sitemap); normalized incremental URL deduplication; trusted/non-trusted
Star Wars relevance policy; 90-day and publication-precision handling; pre-AI Review / Character
Spotlight filtering; bounded Korean OpenAI output validation; article/source failure isolation; and
structured per-source collection reports. A one-time idempotent maintenance pass moves legacy
published editorial items to review while preserving explicit administrator publication overrides.

Live endpoint verification on 2026-09-20 returned HTTP 200 for all seven configured discovery
endpoints and confirmed their expected HTML, RSS, or sitemap formats. Deterministic coverage is
available through `pnpm test:collection` (30 assertions), alongside the unchanged Phase 1/2 suites.
The collector remains manually triggered; scheduled hosted execution belongs to Phase 7.

Production regression hardening: the single-owner administrator is authorized server-side with the
configured `HOLOCRON_ADMIN_USERNAME`, `HOLOCRON_ADMIN_PASSWORD`, and
`HOLOCRON_ADMIN_SESSION_SECRET`. Successful login issues a signed, HttpOnly session cookie; missing
configuration fails closed. ChatGPT identity headers, Sites user IDs, display names, and legacy D1
identity rows are not authorization inputs. The first authorized management-state load runs the same
idempotent, override-safe editorial maintenance used by collection, so legacy public Review /
Character Spotlight rows do not wait for a full source refresh.
Phase 3 is complete: production verification confirmed `/admin`, session-protected management APIs,
seven-source collection, OpenAI processing and recovery, editorial filtering/maintenance, and Korean
title/summary publication.

Goal: make the seven-source collector reliable enough for unattended hosted operation.

Tasks:

- Keep incremental URL-based duplicate skipping.
- Confirm each of the seven source feeds / adapters behaves independently.
- Keep `review` and `character spotlight` exclusions.
- Verify Star Wars relevance checks on non-trusted feeds.
- Make failure reports source-specific and actionable.
- Avoid one source failure blocking others.
- Split source-specific collection behavior into adapters when the central collector becomes too broad, following `AGENTS.md`.
- Validate Korean title / summary / category output before persistence.
- Keep fallback behavior for unavailable OpenAI processing.

Validation:

- Re-running collection does not duplicate existing article URLs.
- New articles are added without rebuilding historical data.
- One broken source does not break the complete refresh.

---

# Phase 4 — Works Archive

Status: **Complete — production verified**

Implemented: a dedicated D1 `works` table with an additive Drizzle migration; an independently
validated Works domain/repository/service; a poster-first `/works` archive; and session-protected
`/admin/works` status controls. The initial D1 dataset is seeded once from legacy content data only
(titles, dates, official URLs and existing image URLs), while status remains explicitly administrator
controlled. News collection, article status, grouping, and source visibility remain separate.

Goal: bring the strongest useful non-news feature from the first Holocron into the new architecture without copying the old implementation structure.

Tasks:

- Add a dedicated works data model and Drizzle migration.
- Keep works separate from news articles.
- Add work type values:
  - 영화
  - 드라마
  - 애니메이션
  - 기타
- Add work status values:
  - `upcoming`
  - `recent`
  - `archive`
- Add poster URL, Korean title, original title as needed, release date, official URL, and franchise data.
- Add admin controls for work status so `recent` can move to `archive` earlier or later than the default one-month expectation.
- Build the Works Archive view.
- Add left/right archive navigation between News and Works.
- Use vertical poster-first cards.
- Show Korean title / type / release date over a black bottom gradient on desktop hover.
- Use tap to reveal the same information on mobile.

Validation:

- Works data does not introduce article-specific special cases into the news modules.
- Mobile users can reveal work metadata without hover.

---

# Phase 4.1 — Works Catalog Management & Catalog Completion

Status: **Implementation complete — production verification pending**

Implemented: season-aware optional `series_key` / `season_number` metadata; a targeted, additive D1 catalog migration that preserves existing administrator statuses; completion of the nine Skywalker Saga films plus *Rogue One*, *Solo*, and the theatrical *The Clone Wars*; season-level Ahsoka, Andor, The Mandalorian, and The Bad Batch release units; and session-protected Works create, edit, delete, and status controls. Poster intake remains URL-only and has a safe branded fallback. Featured Work and destination rules remain Phase 5 work.

Validation: `pnpm test:works-catalog` covers date precision, catalog additions, targeted/idempotent migration behaviour, CRUD service boundaries, authentication guard, and poster fallback in addition to the existing Works suite.

---

# Phase 4.2 — Works Metadata Importer

Status: **Implementation complete — production TMDB configuration and poster workflow verification pending**

Goal: let the authenticated Works administrator search TMDB for movie or TV-season metadata, review an editable draft, and then save it through the existing Works CRUD path. TMDB is import-time assistance only: D1 remains the catalog source of truth, public `/works` never calls TMDB, and no automatic synchronization is introduced. Provider identifiers are retained only for duplicate detection and review.

Validation:

- A TMDB movie and a TV season normalize to the existing Works draft model.
- Season 0 is not presented as a default catalog candidate.
- Import never changes a Work status without an administrator save.
- Unauthenticated import endpoints are rejected and a missing server token fails closed.
- TV-season poster refresh queries season images first, persists explicit poster provenance, and labels a series-poster fallback for administrator review. Public `/works` remains D1-only.

---

# Phase 5 — Featured Work and Destination Rules

Status: **Implementation complete — production verification pending**

Implemented: a deterministic, derived `기대작` projection (latest `recent` movie first, otherwise the nearest dated `upcoming` work); one shared destination resolver for featured and normal cards; an official-link unavailable state; Disney+ destinations for non-theatrical destinations; and an accessible three-choice ticket dialog for CGV, 롯데시네마, and 메가박스. No Works schema, catalog, or administrator CRUD change is required.

Goal: complete the intended works UX.

Tasks:

- Add one large `기대작` / featured-work card.
- Selection behavior:
  1. allow a current relevant theatrical `recent` work to occupy the featured position,
  2. otherwise use the nearest `upcoming` work.
- Implement destination rules:
  - `upcoming` → StarWars.com official work / announcement page,
  - `recent` movie → ticketing popup,
  - `recent` non-movie → Disney+ homepage,
  - `archive` → Disney+ homepage.
- Ticketing popup contains:
  - CGV
  - 롯데시네마
  - 메가박스
- Keep destination URLs configurable rather than scattered through UI components.

Validation:

- The featured work changes predictably when status / dates change.
- An administrator can handle early theater removal by moving a movie to `archive`.
- A long-running movie can remain `recent` longer.

---

# Phase 6 — AI Assistant Beta Placeholder

Status: **Complete — production verified**

Implemented: a responsive AI Assistant beta card in the News Archive rail, positioned above the unchanged grouped-story explanation. Its button opens an accessible `COMING SOON` dialog only; no assistant API or AI workflow was added.

Validation: UI regression assertions, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`, the existing story / story-stack / admin-UX suites, and production desktop/mobile browser checks passed. No physical-device QA was performed.

Goal: reserve the product location for AI without exposing an unfinished assistant.

Tasks:

- Add an `AI 도우미` card above the existing `같은 소식은 하나로` explanation.
- Keep the grouped-story explanation visible.
- Make the AI button open a `COMING SOON` modal / message only.
- Do not build script generation or general assistant logic yet.

Validation:

- The beta UI clearly communicates that AI is planned, not broken.
- No unused AI assistant backend complexity is added early.

---

# Phase 7 — Scheduled Hosted Collection

Status: **Complete — production verified**

Implemented: a six-hour GitHub Actions schedule and manual dispatch call an authenticated production-only `POST` endpoint. Manual and scheduled requests share one run service and the existing collector, while an atomic 20-minute D1 lease prevents cross-instance overlap. The existing `last_collection` record now includes trigger, timing, status, counts, source results, and failure information, and the administrator UI identifies the latest trigger.

Production validation: the same scheduler secret is configured in GitHub Actions and the Sites production environment, the workflow is active on canonical `main`, production deployment completed, and GitHub Actions manual dispatch remains operational. A natural `schedule` event (run 36272330405) completed successfully on 2026-09-26 at 21:16 UTC, and the production `last_collection` record matched that invocation with `trigger: scheduled`, `status: success`, and 2 newly collected articles. The endpoint rejected unauthenticated `GET` and `POST` requests as designed, and the public News and Works archives remained healthy.

Phase 7 is complete after production verification of the natural scheduled invocation.

Goal: make the public beta useful without the owner's PC or manual refresh.

Tasks:

- Add hosted scheduled execution for collection.
- Use a cadence appropriate for news freshness and API cost.
- Ensure scheduled collection reuses the same collection pipeline as manual admin refresh rather than creating a second implementation.
- Preserve manual admin controls for on-demand collection.
- Record last run time and useful run results / failures.
- Confirm that automatic collection respects all administrator overrides.

Validation:

- The owner's computer can be off.
- New eligible articles appear after scheduled runs.
- Scheduled runs do not duplicate articles or undo manual corrections.

---

# Phase 8 — Beta QA, Feedback, Analytics, and Public Beta

Status: **Implementation in progress — Phase 8A production verified; Phase 8B-1/B-2 QA partly verified; viewport release gate pending**

Phase 8A implementation: the public News Archive provides an accessible, prominent left-side `메모 남기기` CTA beside the latest-story cards, while Works retains its header entry. Both use the same server-only Discord delivery endpoint and dialog. A protected `/admin/analytics` view uses first-party D1 aggregates because Sites traffic analytics are available in the Sites management UI but do not expose an application data source for this administrator page. QA traffic and the future public-beta period remain separate; starting a beta period does not delete earlier rows.

Production validation: Sites version 41 deployed with the Discord webhook stored as a secret. The production feedback endpoint accepted `HOLOCRON Phase 8A production test` after Discord returned success, and no Worker errors were recorded. Controlled News and Works requests produced the expected `qa`-period D1 aggregates while the beta start marker remained unset. Production browser QA confirmed the left-side News CTA, existing Works entry, feedback dialog close path, real administrator login, `/admin/analytics` metric/table rendering, logout, and post-logout route protection.

Phase 8 remains incomplete. The authenticated administrator rendering blocker is resolved. Dedicated 1440px / 768px / 390px / 375px responsive browser checks, the remaining beta checklist, and the public-beta release are still pending. The Site was already public under access-policy revision 2 before Phase 8A; this work preserved that audience instead of changing it.

Phase 8 pre-beta UX follow-up implementation adds a bottom-right AI placeholder launcher, compact mobile secondary-source strips, omission of an empty Recent Works section, persistent administrator article-title overrides, bottom-center News/Works scroll-to-top controls, five-row responsive News pagination, combined News search/category filtering, public Works type filtering, authenticated site-copy management for the News/Works hero and fixed explanatory/footer copy, lightweight feedback identity controls using the existing anonymous browser cookie plus a required self-reported YouTube nickname, and a first-class Daily Quiz tab with administrator-authored/scheduled quizzes. Site-copy values reuse the existing D1 `settings` table and fall back to repository defaults, so copy changes do not require a schema migration or application redeploy. The title override is an additive field and does not replace the generated title or change story grouping. Search/filtering runs on grouped public stories before pagination, with page size calculated as the current column count multiplied by five rows.

Daily Quiz is now part of the pre-beta implementation scope. Public `/quiz` shows the newest eligible quiz plus a quiz archive; each quiz has two to five answer choices, one optional hero-image URL and destination, optional per-choice image URLs, one correct answer, and an explanation. A separate quiz title is no longer authored or rendered. Hero and choice image focal position/zoom metadata reproduce the same 1:1 crop in administrator previews and public rendering. Participation reuses the anonymous browser cookie and D1 enforces one response per quiz + session hash. Immediately after selection the correct answer, explanation, total responses, and aggregate choice percentages are revealed. `/admin/quiz` supports create/edit/delete, draft, immediate publish, and explicit KST scheduled publish. Scheduled publication is evaluated from the saved timestamp at request time and does not add another cron job. Migration `0011_daily_quiz.sql` adds the quiz tables, while additive migration `0012_quiz_image_crop.sql` adds crop and hero-link metadata. Images remain URL-only and no user account or upload-storage system is introduced. Quiz page views join the existing privacy-conscious beta analytics scopes.

This follow-up remains **Implementation in progress / QA pending**. Production verification now covers the authenticated article-title override save/public-search/restore cycle, D1 `title_override` presence, two-column pagination, combined News search/category filtering, AI and scroll controls, empty Recent Works omission, public Works filters, administrator Works/Analytics rendering, logout protection, and the full deterministic regression suite. The available production browser remained fixed at 1363×936px, so exact 1440px / 768px / 390px / 375px viewport evidence is still NOT TESTED and the release gate remains open. Phase 8 must not be marked complete and the beta analytics start marker must remain unset until that gate is resolved.


Pre-beta Site copy and feedback-session production verification is complete. Authenticated Site copy changes were observed on public News without redeployment and restored to the exact original text. Migration `0010_feedback_sessions.sql` is present in production D1. A real feedback session completed success → 429 cooldown → administrator ban → 403 blocked submission → administrator unban → success, finishing unbanned with two delivered messages. The Discord endpoint accepted both successful sends; direct visual inspection of the Discord channel was not available in this pass. All 22 deterministic suites (536 assertions), lint, typecheck, and build passed. Site audience remains the pre-existing `public` policy revision 2, analytics remains in `QA MODE`, and `beta_analytics_start_at` remains unset.

Phase 8 is still **Implementation in progress / QA pending** because exact 1440px / 768px / 390px / 375px production viewport evidence and the later beta activation checklist remain open. Phase 9 has not started.

Daily Quiz production verification is complete for the available 1363×936 browser and deterministic suite. Production migration `0011_daily_quiz.sql` created the three quiz tables through the normal deployment path. A five-choice quiz passed draft invisibility, KST scheduled publication without cron, pre-vote answer/explanation secrecy, image loading, immediate result/percentage reveal, refresh restoration, post-response choice locking, metadata-only editing, analytics visibility, deletion, and zero-residue checks. A pre-vote explanation leak in the public projection was fixed before deployment. All 23 suites (614 assertions), lint, typecheck, and build passed. Direct duplicate POST and a truly isolated second browser session were not available for production-browser execution but are covered by the 42-assertion deterministic quiz suite.

Phase 8 remains **Implementation in progress / QA pending**. Exact 1440px / 768px / 390px / 375px production viewport checks, physical-device QA, and the later beta activation checklist are still open. The Site remains on public access-policy revision 2, `beta_analytics_start_at` remains unset, and Phase 9 has not started.

Goal: launch a stable public beta, observe real usage for roughly 1–2 weeks, collect feedback and usage evidence, then close the public beta temporarily while post-beta development continues.

Tasks:

- Complete the existing beta QA checklist:
  - desktop layout,
  - common mobile widths,
  - stacked-news tap behavior,
  - work-card tap behavior,
  - administrator authorization,
  - merge / split / exclude / restore persistence,
  - seven-source collection,
  - OpenAI failure fallback,
  - works destinations,
  - cinema popup links,
  - scheduled collection,
  - server-only secrets,
  - copyright / attribution wording,
  - Daily Quiz create/edit/schedule/publication,
  - one-response-per-browser-session behavior,
  - immediate answer + percentage reveal,
  - Quiz desktop/mobile layout.
- Require a successful natural GitHub Actions `schedule` invocation before treating scheduled collection as production-verified.
- Add a public `메모 남기기` feedback entry for beta users.
  - Feedback is submitted to HOLOCRON server-side.
  - A self-reported YouTube nickname is required, but it is explicitly not treated as verified YouTube identity.
  - The existing anonymous browser cookie is hashed server-side and represented by a short `HK-...` administrator tag; IP, email, and raw cookie values are not stored for this feature.
  - The administrator can block or unblock feedback submission for a tagged browser session; cookie deletion or another browser/device can create a new session, so this is a lightweight beta abuse control rather than permanent identity enforcement.
  - The server forwards the message, nickname, and short anonymous tag to a dedicated Discord feedback channel.
  - The Discord webhook / credential must remain a server-only secret and must never be exposed to the browser.
  - Keep the form intentionally small; beta feedback collection is the goal, not a full user-account system.
- Add the lightweight public Daily Quiz for beta participation.
  - Two to five answer choices per quiz, with optional main and per-choice image URLs.
  - Reproduce administrator-adjusted 1:1 image position/zoom and support an optional safe main-image destination.
  - Reuse the anonymous browser session and accept one response per quiz/browser session.
  - Reveal the correct answer, explanation, total participation, and aggregate percentages immediately after selection.
  - Provide authenticated administrator CRUD plus draft / immediate / KST scheduled publication.
  - Keep image intake URL-only and keep quiz publication independent of the news scheduler.
- Add an administrator-only analytics view for the beta report.
  - First confirm whether the current hosting platform exposes usable site analytics.
  - If not, add the smallest privacy-conscious aggregate instrumentation needed to understand daily usage.
  - Prioritize daily visitors / visits, page views, and simple News vs Works vs Quiz usage over invasive user profiling.
  - Do not expose the analytics view publicly.
- Preserve the existing public Site audience unless the owner explicitly changes the release policy.
- Operate the beta for approximately 1–2 weeks.
- During the beta, collect:
  - user feedback,
  - usage / traffic metrics,
  - operational failures,
  - mobile / browser issues,
  - feature requests,
  - scheduler / collector reliability observations.
- At the end of the beta, record a short beta-results summary for the next development cycle.
- After the beta window ends, temporarily close the public site or place it in a clear maintenance state while Phase 9 and Phase 10 development proceeds. Administrator / development access may remain available as needed.

Release timing:

- **Public beta target:** late September 2026.
- **Beta duration:** approximately 1–2 weeks.
- The beta is intentionally time-bounded; it is not the final continuous public launch.

Validation:

- Real beta users can submit feedback without exposing Discord credentials.
- The administrator can review useful aggregate beta traffic / usage numbers.
- Beta findings can be summarized after the 1–2 week run.
- The site can transition cleanly from public beta to temporary maintenance without damaging D1 data, secrets, or deployment history.

A custom domain is desirable but is not a beta blocker.

---

# Phase 9 — Full AI Assistant

Goal: implement the full AI feature after the public beta has ended and its findings have been reviewed.

Planned capabilities:

- Answer questions about news stored in HOLOCRON.
- Find related stories for a specific work / character / production.
- Support YouTube creator research.
- When the user requests a script plan:
  1. find related archived stories,
  2. ask the user to select stories,
  3. extract key factual points,
  4. consolidate duplicate facts,
  5. distinguish official information / reporting / uncertain claims where possible,
  6. propose a script outline or first draft plan.

Rules:

- Use selected archive material as context.
- Preserve source attribution.
- Do not invent information absent from available evidence.
- Keep this feature architecturally separate from collection and persistence logic.
- Incorporate relevant beta feedback before declaring the assistant ready for final launch.

---

## Phase 9C.1 — Account & Credit Design

Status: **Design approved / documentation only**

Authoritative design: [ACCOUNT_CREDIT_DESIGN.md](ACCOUNT_CREDIT_DESIGN.md).

- Define Guest/account identity before public AI generation.
- Use one auditable Credit ledger for rewards, AI spending/refunds, Guest migration, and future Racing stake/payout.
- Guest cap 10 CR; no product-level cap for logged-in accounts.
- Current pricing: Q&A 5, planner/outline 7, full draft 15, revision 3 CR.
- Current rewards: Guest first visit +1, account first login +3, one-time first-visit/opening +1, weekly attendance +1 for Days 1–6 and +5 on Day 7, first-submit Quiz correct +3, first Web Push enable +1.
- Preserve global/network abuse controls and provider-spend hard ceiling independently from Credit.

No schema/API/OAuth/deployment belongs to this design-only phase.

## Phase 9C.2 — Guest, Login & Credit Implementation

Status: **A/B/C local implementation complete; private/browser and real Google acceptance pending**

Implement browser-bound Guest identity, minimal Google OAuth, one-time Guest→account migration, append-only/idempotent Credit ledger, reward claims, balance projection, atomic debit/refund, Web Push first-enable reward plumbing, and backup/privacy boundaries.

Do not implement Galactic Racing visuals/simulation in this phase.

### Phase 9C.2-A — Account / Guest / Credit Foundation

Status: **Implementation complete — local validation passed; private migration/deployment pending**

Dedicated signed Guest cookie; generic user/provider linkage; shared principal/wallet; immutable ledger with atomic idempotency, cap/debit/refund guards; additive migration 0016 and backup v4. Zero starting balances; A itself added no public reward activation. B connects rewards below. See [implementation record](devlog/2026-10-14-account-credit-foundation.md).

### Phase 9C.2-B — Guest Credit Rewards

Status: **Implementation complete — 39 local suites pass; private deployment and actual browser/mobile acceptance pending**

First visit +1, opening +1, KST Monday–Sunday attendance (1/1/1/1/1/1/5, missed-day reset), atomic first-response Quiz reward and public balance/attendance disclosure reuse A. No schema change; backup stays v4/0016. Existing Quiz identity/results are preserved. See [implementation record](devlog/2026-10-14-guest-credit-rewards.md).

### Phase 9C.2-C — Google Login + Guest→Account Migration

Status: **Implementation complete — local acceptance passed; private deployment and real Google/browser verification pending**

Google openid-only Authorization Code/S256 PKCE, signature-verified ID tokens, separate signed Account sessions, +3 once, atomic once-per-account Guest migration and reward provenance reuse 0016. The simultaneous 5+5 Guest test resolves one Account at 8 CR and preserves the losing Guest at 5. No schema change or token persistence. See [implementation record](devlog/2026-10-15-google-login-account-migration.md).


## Phase 9D — Grounded AI Assistant Implementation

Status: **9D-A/B/C local acceptance complete; 9D-D workspace implemented on canonical, local verification checkpoint. Hosted migration, actual provider and browser/device acceptance pending. AI remains disabled.** Historical milestones below describe the original plan.

Implement the Phase 9C grounded Q&A and Script Planner using the Account/Credit admission layer. The original anonymous-only assistant quota design is no longer sufficient as the sole product gate; network/global safety limits remain defense-in-depth.

Technical failure before valid delivery uses the approved capacity-first refund: full, partial or zero-applied settlement is recorded honestly. Deliberate regeneration after a valid result is a new charged request. See [workspace implementation](devlog/2026-10-16-assistant-workspace.md); no Production or public activation is authorized by local implementation.

## Phase 9R — Galactic Racing

Status: **9R-A local simulator + 2D prototype implemented / not deployed**

Authoritative design: [RACING_DESIGN.md](RACING_DESIGN.md).

Completed local scope (2026-10-22): versioned deterministic eight-racer simulation, bounded events/retirements, immutable timeline Replay, standalone SVG broadcast and 40,000-race Monte Carlo measurement. [Local execution](racing/9R_A_LOCAL_PROTOTYPE.md) · [balance report](racing/9R_A_BALANCE.md). Production, Credit, accounts, scheduler and markets are not connected.

Remaining product design:

- 8 original racers, 7 daily races per weekly season.
- Race at 21:00 KST; qualifying 20:00; daily prediction closes 20:55.
- Daily winner + season champion Credit prediction markets.
- One racer per account/market; maximum 30 CR stake.
- Pari-mutuel crowd odds.
- One server-generated deterministic race timeline shared by all viewers and Replay.
- 2D camera-facing racers on lightweight 3D vehicles/tracks.
- Normal/Reverse/Mirror, environment skins, map event tables, and Reverse overlays toward roughly 14–20 distinct-feeling variants.

Racing is its own domain. It must not destabilize News, Works, Quiz, Account/Credit, or AI work. It is not automatically a final-launch blocker unless explicitly promoted to one.

---

# Phase 10 — Post-Beta Final Launch Expansion

Status: **Planned — target late October 2026 final launch**

Goal: turn the beta-tested web product into the intended final-launch version, incorporating beta findings and expanding the product without destabilizing the archive core.

## 10.1 Beta findings and source expansion

- Fix release-relevant issues discovered during the beta.
- Add more Star Wars news sources after the beta rather than expanding the source set immediately before beta.
- Every new source must use a source-specific adapter and preserve the existing failure-isolation, deduplication, relevance, and administrator-override rules.
- Do not reduce the reliability of the existing seven-source pipeline merely to increase source count.

## 10.2 Featured Work detail hero

Keep ordinary Works cards in their current compact poster-first design.

Only the single `기대작` / Featured Work becomes a wider, information-rich hero panel:

- poster on the left,
- detailed work information on the right,
- responsive stacking on narrow screens.

Planned detailed fields include, where known:

- Korean / original title,
- director / creator,
- release date,
- release destination or platform / theater context,
- principal cast,
- synopsis,
- existing status-aware destination action.

Do not require every field to exist before rendering the card; unknown data should degrade cleanly. The Featured selection rule remains deterministic unless the product specification is explicitly changed.

## 10.3 KakaoTalk news notifications

Add an opt-in way for users to receive notifications for newly published HOLOCRON news through KakaoTalk.

Product intent:

- the user explicitly opts in,
- the experience may resemble following / adding an official notification channel,
- eligible newly published stories can generate KakaoTalk notifications.

Before implementation, confirm the appropriate Kakao product / API, consent model, message policy, rate limits, and production approval requirements. Do not scrape contacts or infer consent.

## 10.4 Web, desktop, mobile, and paid calendar

The final product direction is:

- Web,
- desktop application,
- mobile application.

The desktop / mobile application work is the **lowest-priority final-launch track** and must not destabilize the core web launch.

Desktop intent:

- a standalone HOLOCRON application similar to a normal desktop app rather than only a browser tab,
- the paid calendar service can run in the background,
- a desktop calendar presentation may remain visible on the desktop in a DesktopCal-like experience,
- upcoming Star Wars work release schedules are synchronized into the calendar automatically.

Mobile intent:

- a mobile HOLOCRON application,
- access to the same core archive / notification / calendar ecosystem as appropriate for mobile.

Paid calendar details, entitlement, account model, desktop packaging, mobile packaging, and store/distribution requirements must be designed before implementation. Do not couple beta infrastructure to an unfinished billing model.

## 10.5 Final launch

- Perform final QA after Phase 9 and the required Phase 10 launch work.
- Reopen / relaunch the public service after the temporary post-beta maintenance period.
- **Final launch target: late October 2026.**
- Preserve beta data and useful feedback / analytics evidence through the transition.

Future directions after the final launch may still include:

- games archive,
- novels archive,
- comics archive,
- additional Star Wars content metadata,
- more franchises,
- personalization / bookmarks,
- independent hosting if product scale or platform constraints justify migration.

---

# Implementation Rule

Do not ask an agent to implement all phases at once.

Preferred workflow:

```text
Choose one phase
→ inspect current architecture
→ make the smallest coherent implementation
→ run lint / build / tests
→ review the diff
→ update roadmap status
→ move to the next phase
```

The objective is not only to ship quickly. It is to keep each future change easier than the last.
