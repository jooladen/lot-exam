# egg-lot-simulator Gap Analysis Report

> **Summary**: Design(Option C) 대비 구현 일치율 95.6% (정적 공식). 기능 결함(Critical) 0건. Gap은 문서 동기화·검증 증거·Minor 품질 항목이며, Act-1에서 처리했다.
>
> **Author**: gap-detector (분석) / Ally (Act-1 조치 기록)
> **Created**: 2026-10-30
> **Status**: Approved
> **Plan**: [egg-lot-simulator.plan.md](../01-plan/features/egg-lot-simulator.plan.md)
> **Design**: [egg-lot-simulator.design.md](../02-design/features/egg-lot-simulator.design.md)

---

## Context Anchor

| Key | Value |
|-----|-------|
| **WHY** | 표준(ISO 9001/22005)이 요구하는 랏 추적과 회사별 정책의 경계를 그림으로 이해하기 위해 |
| **WHO** | 준 본인 (SI 29년 풀스택, MES 도메인 학습 중). 이후 고객 설명용 데모로도 재사용 가능 |
| **RISK** | 표준 조항을 부정확하게 인용하면 잘못된 개념이 굳는다 → 확신도를 표기하고 "일반 경향"과 "표준 요구"를 분리 |
| **SUCCESS** | 1단계 7스텝과 카드 A·B·C가 모두 동작하고, trace 함수 단위 테스트가 통과하며, 빌드 에러 0건, 다크·라이트 화면 검증 완료 |
| **SCOPE** | MVP 1차 = 기본 시나리오 7스텝 + 카드 A(Merge)·B(소비·변환)·C(잔량 ID 정책) |

---

## 1. Analysis Overview

- 대상: `src/` 전체 (domain, scenarios, state, components, App/main/index.css)
- 기준: Plan FR-01~13, §3.2 NFR, §4 Success Criteria / Design §3, §5.3~5.7, §6, §8, §9.2, §11
- 범위 제외: API Contract (백엔드 없음). Contract 축은 "도메인 함수 시그니처·이벤트·에러 + 시나리오 데이터 vs Design §3.3/§5.5~5.7"로 대체
- 분석 방식: 독립 에이전트(gap-detector)가 코드와 문서를 읽고 비교했다. 작성자(Ally)의 자기 채점을 피하기 위해서다.
- 런타임 증거 (Do 단계 실행 결과를 인용): typecheck OK, test 39 passed, build OK, lint 0, Playwright로 4개 시나리오 완주, 다크 기본 + 라이트 토글 유지, 390px에서 페이지 가로 스크롤 없음, 콘솔 에러 0

## 2. Overall Scores (Act-1 이전)

| Category | Score | 근거 |
|----------|:-----:|------|
| Structural Match | 96% | §5.3 컴포넌트 전부, §11.1 파일 전부 존재. 감점: §9.2 import 규칙 문구 불일치, index export 이름 차이 |
| Functional Depth | 95% | FR 12.5/13, Page UI Checklist 23.5/24. 오류 폴백 1건 불일치, NFR 2건 부분 충족 |
| Contract (도메인·시나리오) | 96% | 37개 항목 중 35.5 일치 (DomainError `detail` 누락, 오류 시 상태 유지 방식 불일치) |
| Architecture Compliance | 95% | domain은 React·외부 모듈 import 0건. scenarios는 state·components·React를 import하지 않음 |
| Convention Compliance | 93% | type/as const/상수 추출 준수, console 0건. 50줄 초과 함수 3개 |

**Overall (정적) = 96×0.2 + 95×0.4 + 96×0.4 = 95.6%** → 90% 이상이라 Report 진입 조건 충족

## 3. Functional Requirements

| ID | 상태 | 근거 |
|----|:---:|------|
| FR-01 입고·농장정보·랏ID | ✅ | `ev.receive` + `FARM_SUNNY(code A1234)`, 족보 노드 "농장코드 A1234" |
| FR-02 Split·부모 CONSUMED·간선 | ✅ | `applySplit`, 테스트 #4, 족보에서 흐린 노드 |
| FR-03 출하 → 마트 | ✅ | `applyShip` locationId, `FloorView.groupByArea` |
| FR-04 상한 계란 🔴, 랏 🟡 Hold | ✅ | `buildInteractionEvents` → DEFECT_FOUND + HOLD, `EggGrid` 💀 |
| FR-05 역추적 순차 애니메이션 | ✅ | `computeHighlight` depth × `TRACE_STEP_DELAY_MS` |
| FR-06 정추적·리콜 범위 | ✅ | `computeRecallScope`, `RecallSummary` |
| FR-07 판정 → 상태·로그 | ✅ | `applyDisposition`, `ExplainPanel` 판정 버튼 |
| FR-08 Merge → 농장 2곳 | ✅ | `mergeScenario`, 계란 60·농장 2·출하처 2 |
| FR-09 소비·변환 역추적 | ✅ | `consumeScenario`, PRD-001 → 001-A → 001 → FARM-A |
| FR-10 잔량 정책 토글 | ✅ | `buildRemainderScenario(policy)`, `PolicyToggle` |
| FR-11 배지 + 툴팁 | ⚠️→✅ | 동작함. ISA-95 아이콘 📐 vs 문서 📘 → Act-1에서 문서를 📐로 통일 |
| FR-12 이전/다음/처음부터 | ✅ | `useSimulator.prev/next/reset`, `dropUserEventsAfter` |
| FR-13 다크 기본 + 토글 | ✅ | `index.html class="dark"`, `state/theme.ts`, `ThemeToggle` |

## 4. Gap List (확신도 ≥ 80%)와 Act-1 조치

| # | Severity | 항목 | Act-1 조치 | 결과 |
|---|:---:|------|------|:---:|
| 1 | Important | ROADMAP 미갱신 (Plan DoD) | ROADMAP 전 마일스톤 갱신 | ✅ |
| 2 | Important | 스크린샷 증거 부분 (카드 B 없음, 라이트 부족) | `consume-recall-light.png` 추가 (카드 B 리콜 + 라이트 모드 + 역할 기호) | ✅ |
| 3 | Important | Design 문서 미동기화 | Design v0.2: §2.0, §2.2, §2.3, §5.3, §5.4, §5.6, §6, §9.2, §10, §11.1, §11.4 갱신 | ✅ |
| 4 | Minor | 오류 시 빈 상태로 폴백 (Design은 마지막 정상 상태 유지) | 문서를 코드에 맞춤 (오류는 시나리오 데이터 결함이라 복구 UX 불필요, 무결성 테스트로 사전 차단) | ✅ 문서 |
| 5 | Minor | `DomainError.detail` 없음 | 문서에서 삭제 (message에 포함) | ✅ 문서 |
| 6 | Minor | 그래프 하이라이트가 색만으로 역할 구분 | `HIGHLIGHT_ICON`: 노드에 "● 시작 / ▲ 역추적 / ▼ 정추적" 표시 | ✅ 코드 |
| 7 | Minor | ISA-95 아이콘 📐 vs 문서 📘 | Plan·Design을 📐로 통일 (ISO와 다른 표준 계열임을 구분) | ✅ 문서 |
| 8 | Minor | 50줄 초과 함수 3개 | `App` → `ControlBar` 분리, `buildRemainderScenario` → `REMAINDER_LAYOUT` 상수 분리. `useSimulator`는 유지 (아래) | ⚠️ 2/3 |
| 9 | Minor | EU 178/2002 인용이 Plan 확인 목록 밖 | Plan §1.3 References에 추가 | ✅ |
| 10 | Minor | 카드 C 탭 제목 중복 하드코딩 | `REMAINDER_SCENARIO_TITLE` 상수로 공유 | ✅ |

**Act-1 중 추가로 발견해 고친 것 (gap-detector 범위 밖):**

| 항목 | 원인 | 조치 |
|---|---|---|
| 판정을 REWORK로 하면 리콜 범위가 30 → 29로 바뀜 | 리콜을 현재 상태로 다시 계산함 | 리콜 범위를 RECALL 스텝 시점 상태로 고정 (`findActiveFocus`가 `focusStepIndex` 반환) + 회귀 테스트 추가 |
| 15개를 모두 소비했는데 로그에 "(잔량은 같은 ID 유지)"로 표시 | 정책 라벨을 무조건 붙임 | "(잔량이 남으면 같은 ID 유지)"로 수정, 라벨 축약 |
| 제품 아이콘 🍳이 🔍처럼 보임 | 환경별 이모지 폰트 차이 | CSS "말이" 칩으로 교체 |
| 모바일에서 족보 그래프 글자가 너무 작음 | SVG가 화면 폭으로 축소됨 | 최소 폭 540px + 패널 내부 가로 스크롤 (페이지 가로 스크롤은 없음) |
| dev 서버가 도구 호출마다 전체 새로고침 | bkit 훅이 `.bkit/runtime`에 기록 | `server.watch.ignored`에 `.bkit/**`, `.playwright-mcp/**` 추가 |

**남은 항목 (의도적으로 유지):** `useSimulator`(약 65줄)는 50줄을 넘는다. 상태 4개와 액션을 한 훅에서 반환하는 구조라, 쪼개면 오히려 흐름을 추적하기 어려워진다. 2차에서 액션이 늘면 `useSimulatorActions`로 분리한다.

## 5. Success Criteria (Plan §4) — Act-1 이후

| 기준 | 상태 | 근거 |
|------|:---:|------|
| FR-01~13 구현 | ✅ | §3 |
| trace 단위 테스트 | ✅ | `domain.test.ts` Design §8.2 #1~12 + α, `scenarios.test.ts` 무결성 + 리콜 고정 회귀. 39 passed |
| typecheck / build 에러 0 | ✅ | 최종 실행 OK |
| Playwright 스크린샷 (다크·라이트) | ✅ | `.playwright-mcp/` 기본 4장, Merge, 소비(라이트), 잔량(라이트·다크 모바일) |
| ROADMAP.md 갱신 | ✅ | M0~M10 |
| domain이 React를 import하지 않음 | ✅ | grep 0건 |
| 파일 300줄 / 함수 50줄 이하 | ⚠️ | 파일 최대 250줄. 함수는 `useSimulator`만 초과 (§4 남은 항목) |
| 디버그 로그 없음, lint 0 | ✅ | console 0건, oxlint 0 |

## 6. Runtime Verification (Design §8.3 / §8.4)

| # | 항목 | 결과 |
|---|---|:---:|
| L2-1 | 첫 로드: 기본 탭, 스텝 1, 이전 비활성 | ✅ |
| L2-3 | 스텝 4에서 다음 비활성 + 안내 | ✅ (`blockedAt4: true`) |
| L2-4 | 계란 클릭 → 💀, HOLD, 다음 활성 | ✅ |
| L2-5 | 리콜 "계란 30개 · 출하처 1곳" | ✅ |
| L2-6 | 판정 → 상태 변경·로그 기록, 나머지 버튼 비활성 | ✅ |
| L2-7 | 이전 → 판정 이벤트 제거, 다시 선택 가능 | ✅ (로그 7 → 6) |
| L2-8 | 테마 토글, 새로고침 후 유지 | ✅ |
| L2-9 | 정책 토글 → `LOT-001-A-R1` 노드 나타남/사라짐 | ✅ |
| L3-1~4 | 시나리오 4종 완주 | ✅ 30/1 · 60/농장2/2 · 15+5줄/2 · 23+2줄 (양 정책) |
| L3-5 | 390px: 세로로 쌓임, 페이지 가로 스크롤 없음 | ✅ (scrollWidth 375 ≤ 390) |

E2E 테스트 파일(`tests/e2e/*.spec.ts`)은 만들지 않았다. Playwright MCP로 수동 실행했고, 2차에서 자동화를 권장한다.

## Version History

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 0.1 | 2026-10-30 | Initial gap analysis (Overall 95.6%, static) | gap-detector |
| 0.2 | 2026-10-30 | Act-1 조치 결과와 런타임 검증 결과 기록 | Ally |
