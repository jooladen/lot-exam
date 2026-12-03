# egg-lot-simulator-v2 Gap Analysis Report

> **Summary**: Plan FR-14~23 전부 충족, Design 대비 일치율 약 96% (자체 분석). 구현 중 발견한 논리 오류 2건과 표시 결함 1건을 수정했다.
>
> **Author**: Ally (자체 분석 — 사용자가 질문 없이 끝까지 진행을 요청하여 독립 에이전트 분석은 생략)
> **Created**: 2026-10-30
> **Status**: Approved
> **Plan**: [egg-lot-simulator-v2.plan.md](../01-plan/features/egg-lot-simulator-v2.plan.md) · **Design**: [egg-lot-simulator-v2.design.md](../02-design/features/egg-lot-simulator-v2.design.md)

---

## Context Anchor

| Key | Value |
|-----|-------|
| **WHY** | 1차 개념 위에 "번호를 붙이는 단위"라는 다음 개념을 초보자 눈높이로 쌓기 위해 |
| **WHO** | 준 본인 (MES 도메인 입문 단계) |
| **RISK** | 난각번호를 시리얼로 오해시키는 것 |
| **SUCCESS** | 카드 D·G 동작 + 수치 테스트 고정, 핵심 한 줄, 용어 사전 10개 이상, 업종표, 1차 회귀 0 |
| **SCOPE** | D, G, 핵심 한 줄, 용어 사전, 업종표 |

> ⚠️ 이번 분석은 작성자가 직접 했다. 1차처럼 독립 에이전트가 검토하지 않았으므로 판단이 치우쳤을 수 있다. 대신 아래 근거를 테스트와 화면 측정값으로 제시한다.

## 1. Scores

| Category | Score | 근거 |
|---|:---:|---|
| Structural | 97% | Design §3.5 파일 분리, §5.2 컴포넌트, §11.1 파일 전부 존재. `PolicyToggle`은 `OptionToggle`로 대체(설계대로) |
| Functional | 97% | FR 10/10. 설계에 없던 "클릭 가능 칸 제한" 추가 (§3 참고) |
| Contract | 94% | 타입·함수 시그니처 일치. 차이: `Interaction.allowedSlots`, `EggGrid.eggLabels` 추가 (Design에 반영함) |
| **Overall (정적)** | **≈96%** | 97×0.2 + 97×0.4 + 94×0.4 |

## 2. Functional Requirements

| ID | 상태 | 근거 |
|---|:---:|---|
| FR-14 껍데기 번호 표시·모두 같음 | ✅ | LotCard 번호 줄 "1030 A1234 2 · 모든 알 동일", 알 hover 시 같은 번호 |
| FR-15 묶음/낱개 토글, 알마다 고유 번호 | ✅ | `OptionToggle`, hover "낱개 번호 S-001-01" ~ "S-001-30" (30개 측정) |
| FR-16 원인별 리콜 (낱개+세척기만 8개) | ✅ | 화면 4조합 측정: 30/30/30/**8**, 노란 테두리 알 8개, 테스트 V7~V9 |
| FR-17 판 번호 표시, 옮겨 담아도 랏 ID 유지 | ✅ | 🧺 T-01 → T-07, LOT-001 유지 |
| FR-18 판 번호 추적 오답 vs 랏 번호 정답 | ✅ | ❌ "T-01, T-07 거친 랏: LOT-001, LOT-002 → 60개" / ✅ "LOT-001만 → 30개" |
| FR-19 용기 이동은 계보 간선 없음 | ✅ | 테스트 V1 (간선 수 동일), 족보 선 3개 |
| FR-20 전 시나리오 핵심 한 줄 | ✅ | 6개 모두, 무결성 테스트로 확인 |
| FR-21 용어 사전 10개 이상 | ✅ | 16개 (🟢/🔵/관련 카드) |
| FR-22 업종표 4×5 + 일반 경향 안내 | ✅ | 4행, 안내 문구 상단 고정 |
| FR-23 1차 회귀 없음 | ✅ | 1차 수치 30 / 60 / 15+5 / 23+2 테스트 유지, 화면 기본 탭 30개 확인 |

## 3. 구현 중 발견·수정한 문제

| # | 문제 | 원인 | 조치 |
|---|---|---|---|
| 1 | 카드 D에서 사용자가 1번 알을 클릭해도 "세척기 고장(11~18번)"이 원인이 됨 | 클릭 가능한 칸을 제한하지 않음. 이야기와 데이터가 어긋남 | `Interaction.allowedSlots`로 A의 11~15번만 클릭 가능하게 하고, 일관성 테스트 추가 |
| 2 | 낱개 리콜인데 "영향 랏 LOT-001-A(15개)"로 표시 | 랏 전체 수량을 표시함 | 낱개로 특정하면 대상 알 수 표시 (5개, 3개) |
| 3 | "각 계란에 번호 표시"가 카드 아래 한 줄로만 보임 | 알 단위 표시 누락 | 알에 마우스를 올리면 번호가 보이도록 추가 |

## 4. Success Criteria (Plan §4)

| 기준 | 상태 | 근거 |
|---|:---:|---|
| FR-14~23 | ✅ | §2 |
| 카드 D 4조합, 카드 G 테스트 | ✅ | `v2.test.ts` 11개, `scenarios.test.ts` 확장 — 전체 **67 passed** |
| typecheck·build·lint 0 | ✅ | 최종 실행 |
| Playwright (다크·라이트·390px) | ✅ | 스크린샷 3장, 390px scrollWidth 375, 콘솔 에러 0 |
| ROADMAP 갱신 | ✅ | |
| domain React 무의존 | ✅ | grep 0건 (domain, scenarios, content) |
| 파일 300줄 / 함수 50줄 | ⚠️ | 파일은 모두 300줄 이하 (`applyEvent.ts` 분리). `useSimulator` 함수는 약 75줄로 1차보다 늘었다 |

## 5. 남은 항목

| 항목 | 이유 |
|---|---|
| `useSimulator` 50줄 초과 | 3차에서 액션을 `useSimulatorActions`로 분리 권장 |
| 독립 에이전트 검토 없음 | 사용자 요청(질문 없이 끝까지)에 따라 자체 분석. 필요하면 `/pdca analyze egg-lot-simulator-v2`로 재검토 가능 |
| E2E 자동화 없음 | 3차 범위 |

## Version History

| Version | Date | Changes | Author |
|---|---|---|---|
| 0.1 | 2026-10-30 | 자체 Gap 분석 + 수정 기록 | Ally |
