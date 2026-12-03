# egg-lot-simulator Design Document

> **Summary**: 이벤트 로그를 재생(replay)해서 랏 상태와 계보 그래프를 만들고, 그래프 탐색으로 역추적·정추적·리콜 범위를 계산해 화면에 시각화하는 설계 (Option C: Pragmatic)
>
> **Project**: lot-exam
> **Version**: 0.1.0
> **Author**: 준 (with Ally)
> **Date**: 2026-10-30
> **Status**: Draft
> **Planning Doc**: [egg-lot-simulator.plan.md](../../01-plan/features/egg-lot-simulator.plan.md)
> **Roadmap**: [ROADMAP.md](../../ROADMAP.md)

### Pipeline References

| Phase | Document | Status |
|-------|----------|--------|
| Phase 1 | Schema Definition | N/A (이 문서 §3에 포함) |
| Phase 2 | Coding Conventions | N/A (전역 CLAUDE.md + §10) |
| Phase 3 | Mockup | N/A (§5.1 ASCII 레이아웃으로 대체) |
| Phase 4 | API Spec | N/A (백엔드 없음) |

---

## Context Anchor

| Key | Value |
|-----|-------|
| **WHY** | 표준(ISO 9001/22005)이 요구하는 랏 추적과 회사별 정책의 경계를 그림으로 이해하기 위해 |
| **WHO** | 준 본인 (SI 29년 풀스택, MES 도메인 학습 중). 이후 고객 설명용 데모로도 재사용 가능 |
| **RISK** | 표준 조항을 부정확하게 인용하면 잘못된 개념이 굳는다 → 확신도를 표기하고 "일반 경향"과 "표준 요구"를 분리 |
| **SUCCESS** | 1단계 7스텝과 카드 A·B·C가 모두 동작하고, trace 함수 단위 테스트가 통과하며, 빌드 에러 0건, 다크·라이트 화면 검증 완료 |
| **SCOPE** | MVP 1차 = 기본 시나리오 7스텝 + 카드 A(Merge)·B(소비·변환)·C(잔량 ID 정책). 2차 = 카드 D~G + 업종 비교 패널 |

---

## 1. Overview

### 1.1 Design Goals

- **이벤트 = 진실**: 화면의 모든 상태는 `LotEvent[]`를 처음부터 재생해서 만든다. 되돌리기와 이벤트 로그 표시가 별도 구현 없이 따라온다.
- **추적 = 그래프 탐색**: 농장, 랏, 출하처를 모두 노드로 두고, 입고·분할·합치기·소비·잔량·출하를 간선으로 둔다. 역추적과 정추적은 같은 그래프를 반대 방향으로 BFS하는 것뿐이다.
- **시나리오 = 데이터**: 시나리오는 스텝 배열(이벤트 + 해설 + 배지 + 포커스)로 정의한다. 2차 카드는 데이터 파일만 추가하면 된다.

### 1.2 Design Principles

- 도메인(`src/domain/`)은 React를 포함한 외부 모듈을 import하지 않는 순수 TypeScript
- 상태는 두 축으로 분리: **진행 축(stage)** 과 **품질 축(quality)**. 실제 MES에서도 "출하됨"과 "Hold"는 동시에 성립하는 독립 속성이다 (출하된 B를 Hold하는 장면에 필요).
- 단순함 우선: 그래프 레이아웃은 시나리오별 고정 좌표, 애니메이션은 CSS transition만 사용

---

## 2. Architecture Options

### 2.0 Architecture Comparison

| Criteria | Option A: Minimal | Option B: Clean | Option C: Pragmatic |
|----------|:-:|:-:|:-:|
| **Approach** | `App.tsx` 중심, 로직과 UI 혼합 | domain / application / presentation 3계층 + 시나리오 DSL | domain(순수) / scenarios(데이터) / state(훅) / components |
| **New Files** | 약 4 | 약 30 | **35 (테스트 2개 포함, 구현 결과)** |
| **Modified Files** | 0 | 0 | 0 |
| **Complexity** | Low | High | Medium |
| **Maintainability** | Low (300줄 초과 예상) | High | High |
| **Effort** | Low | High | Medium |
| **Risk** | 테스트 불가, 2차에서 리팩터링 필요 | 과잉 설계 | 낮음 |

**Selected**: **Option C** — **Rationale**: 학습의 핵심인 trace 로직을 React와 분리해 단위 테스트할 수 있고, 2차 카드는 시나리오 파일만 추가하면 된다. 백엔드가 없으므로 B의 유스케이스 계층은 불필요하다.

> 비교 단계에서는 C를 "약 14개"로 추정했다. 실제로는 함수 50줄 / 파일 300줄 규칙에 맞춰 나누고, 재생 규칙(`playback.ts`)·인터랙션 변환(`interaction.ts`)·공통 데이터(`common.ts`)를 분리하면서 35개가 됐다. 계층 수는 같고 파일만 잘게 나뉜 것이다.

### 2.1 Component Diagram

```
┌──────────────────────────── App ────────────────────────────┐
│  ScenarioTabs   StepControls   PolicyToggle   ThemeToggle   │
│ ┌─────────────────────┐  ┌───────────────────────────────┐  │
│ │ FloorView           │  │ GenealogyGraph (SVG)          │  │
│ │  └ LotCard × N      │  │  노드: 농장/랏/출하처          │  │
│ │     └ EggGrid       │  │  간선: RECEIVE/SPLIT/MERGE/... │  │
│ └─────────────────────┘  └───────────────────────────────┘  │
│ ┌─────────────────────┐  ┌───────────────────────────────┐  │
│ │ ExplainPanel        │  │ EventLog                       │  │
│ │  └ Badge(+tooltip)  │  │  RecallSummary                 │  │
│ └─────────────────────┘  └───────────────────────────────┘  │
└──────────────────────────────┬──────────────────────────────┘
                               │ useSimulator()
                    ┌──────────▼──────────┐
                    │ state/useSimulator  │  stepIndex, userEvents, policy
                    └──────────┬──────────┘
              ┌────────────────┴────────────────┐
     ┌────────▼────────┐               ┌────────▼────────┐
     │ scenarios/*     │──── import ──▶│ domain/*        │
     │ 스텝·해설·좌표   │               │ replay, trace    │
     └─────────────────┘               └─────────────────┘
```

### 2.2 Data Flow

```
사용자 클릭(다음/계란/판정/정책)
  → useSimulator: stepIndex·userEvents·policy 갱신
  → 이벤트 수집: scenario.steps[0..stepIndex].events + userEvents
  → domain.replay(events) → SimState (lots, edges, defects, farms, destinations)
  → playback.findActiveFocus(scenario, stepIndex) → 현재 스텝 이전의 가장 최근 포커스 + 그 스텝 번호
      (포커스가 없는 스텝에서도 마지막 추적 결과를 유지)
  → domain.computeHighlight(state, focus) → 노드별 역할과 깊이
  → domain.computeRecallScope(리콜 스텝 시점 state, lotId)   (focus가 RECALL일 때)
      리콜 범위는 "리콜을 결정한 시점"의 기록이다. 이후 판정(REWORK로 수량 차감)으로 바뀌지 않도록 고정한다
  → components 렌더 (상태·하이라이트는 props로 주입)
```

### 2.3 Dependencies

| Component | Depends On | Purpose |
|-----------|-----------|---------|
| components/* | state(훅 반환 타입, theme), domain(타입·상수·describe 라벨), scenarios/types(타입·상수만) | 렌더링 |
| state/useSimulator | scenarios, domain | 스텝 진행, 재생, 파생 계산 |
| scenarios/* | domain(타입·상수) | 시나리오 데이터 정의 |
| domain/* | 없음 | 순수 로직 |

---

## 3. Data Model

### 3.1 Entity Definition

타입 구조만 적는다 (구현은 Do 단계).

**상수 (`as const`)**

| 이름 | 값 | 의미 |
|---|---|---|
| `LOT_STAGE` | `IN_STOCK` / `SHIPPED` / `CONSUMED` | 진행 축. CONSUMED는 분할·합치기·소비로 사라진 부모 |
| `LOT_QUALITY` | `OK` / `HOLD` / `SCRAPPED` / `RELEASED` / `RETURNED` | 품질 축 |
| `LOT_KIND` | `RAW` / `CHILD` / `MERGED` / `PRODUCT` / `REMAINDER` | ID 접두어·색상 결정용 |
| `EDGE_TYPE` | `RECEIVE` / `SPLIT` / `MERGE` / `CONSUME` / `REMAINDER` / `SHIP` | 계보 간선 종류 |
| `DISPOSITION` | `SCRAP` / `REWORK` / `RETURN_TO_VENDOR` | 판정 (폐기 / 선별 후 출고 / 반품). 실무 MRB 판정 용어 |
| `REMAINDER_POLICY` | `KEEP_ID` / `NEW_ID` | 카드 C 잔량 정책 |

**타입**

```typescript
type NodeId = string                       // 'FARM-A' | 'LOT-001' | 'DEST-HAPPY' ...

type Farm = { id: NodeId; name: string; code: string }          // code: 난각 농장고유번호 5자리
type Destination = { id: NodeId; name: string }                 // 마트, 편의점

type Lot = {
  id: NodeId
  kind: LotKind
  itemName: string        // '계란' | '계란말이'
  unit: string            // '개' | '줄'
  qty: number
  stage: LotStage
  quality: LotQuality
  locationId: NodeId | null   // SHIPPED면 Destination id, 아니면 null(창고)
}

type GenealogyEdge = { from: NodeId; to: NodeId; type: EdgeType; qty: number }
type Defect = { lotId: NodeId; slot: number }

type SimState = {
  farms: Record<NodeId, Farm>
  destinations: Record<NodeId, Destination>
  lots: Record<NodeId, Lot>
  edges: GenealogyEdge[]
  defects: Defect[]
}
```

**이벤트 (판별 유니온, `type` 필드)**

| type | 주요 필드 | 상태 변화 | 생성 간선 |
|---|---|---|---|
| `RECEIVE` | farm, lotId, qty | RAW 랏 생성 | farm → lot (RECEIVE) |
| `SPLIT` | fromLotId, parts: {lotId, qty}[] | 부모 CONSUMED, 자식 CHILD 생성 | 부모 → 자식 (SPLIT) |
| `MERGE` | fromLotIds[], toLotId | 부모들 CONSUMED, MERGED 생성 | 각 부모 → 새 랏 (MERGE) |
| `CONSUME` | inputs: {lotId, qty}[], product: {lotId, qty, itemName, unit}, remainderPolicy (필수. 잔량 ID는 `{원ID}-R{n}`으로 자동 부여) | PRODUCT 생성. 투입 랏 전량이면 CONSUMED, 일부면 정책 적용 | 투입 → 제품 (CONSUME), NEW_ID일 때 투입 → 잔량 (REMAINDER) |
| `SHIP` | lotId, destination | stage SHIPPED, locationId 설정 | lot → dest (SHIP) |
| `DEFECT_FOUND` | lotId, slot | defects에 추가 | 없음 |
| `HOLD` | lotIds[] | quality HOLD | 없음 |
| `DISPOSITION` | lotIds[], decision | SCRAP→SCRAPPED, REWORK→RELEASED (+불량 수량 차감), RETURN_TO_VENDOR→RETURNED | 없음 |

**잔량 정책 (CONSUME 일부 소비)**

| 정책 | LOT-001-A (15) 에서 7 소비 후 |
|---|---|
| `KEEP_ID` | LOT-001-A가 qty 8로 IN_STOCK 유지. 간선은 CONSUME 하나 |
| `NEW_ID` | LOT-001-A는 CONSUMED, LOT-001-A-R1(REMAINDER, 8) 생성. 간선 CONSUME과 REMAINDER |

### 3.2 Entity Relationships (계보 그래프)

```
[Farm] ─RECEIVE─▶ [Lot RAW] ─SPLIT─▶ [Lot CHILD] ─SHIP─▶ [Destination]
                                 │
                    [Lot CHILD] ─┼─MERGE─▶ [Lot MERGED]
                                 └─CONSUME─▶ [Lot PRODUCT] ─SHIP─▶ [Destination]
                                 └─REMAINDER─▶ [Lot REMAINDER]

노드 1개가 부모 여럿을 가질 수 있음(MERGE, 다중 투입 CONSUME) → 트리가 아니라 DAG
```

### 3.3 도메인 함수 (시그니처와 동작)

| 함수 | 시그니처 | 동작 |
|---|---|---|
| `applyEvent` | `(state: SimState, event: LotEvent) => SimState` | 불변 갱신. 규칙 위반 시 `DomainError`를 던짐 |
| `replay` | `(events: LotEvent[]) => SimState` | 빈 상태에서 `applyEvent`로 reduce |
| `traceBackward` | `(state, nodeId) => TraceResult` | 간선을 역방향으로 BFS. 조상 노드 + 깊이 + 도달한 농장 |
| `traceForward` | `(state, nodeId) => TraceResult` | 간선을 정방향으로 BFS. 자손 노드 + 깊이 + 도달한 출하처 |
| `computeRecallScope` | `(state, lotId) => RecallScope` | ① 역추적으로 RAW 루트를 찾고 ② 각 루트에서 정추적한 뒤 ③ CONSUMED가 아닌 랏만 "현재 존재하는 영향 랏"으로 모음 |
| `computeHighlight` | `(state, focus) => Record<NodeId, {role, depth}>` | focus 종류별로 역할을 부여: DEFECT(시작점) / BACKWARD / FORWARD |
| `describeEvent` | `(event) => string` | 이벤트 로그용 한국어 문장 (이벤트에 농장·출하처 이름이 있어 state 불필요). `DISPOSITION_LABEL`, `REMAINDER_POLICY_LABEL`도 함께 export |

```typescript
type TraceResult = { nodes: { id: NodeId; depth: number }[]; farmIds: NodeId[]; destinationIds: NodeId[] }
type RecallScope = {
  rootLotIds: NodeId[]
  affectedLots: Lot[]         // stage !== CONSUMED
  farmIds: NodeId[]
  destinationIds: NodeId[]
  totalByItem: Record<string, { qty: number; unit: string }>   // '계란' 60개, '계란말이' 5줄
}
type Focus =
  | { kind: 'BACKWARD'; fromId: NodeId }
  | { kind: 'FORWARD'; fromId: NodeId }
  | { kind: 'RECALL'; fromId: NodeId }
```

> **리콜 깊이도 회사 정책입니다.** MVP는 보수적 정책("RAW 루트까지 올라간 뒤 전부 내려감")만 구현합니다. 원인이 농장 단위(예: 살모넬라)라는 가정입니다. 원인이 분할 이후 공정이라면 범위를 좁힐 수 있다는 점은 해설에 🏢 배지로 언급합니다.

### 3.4 도메인 규칙 (DomainError)

| code | 조건 | 교육 포인트 |
|---|---|---|
| `LOT_NOT_FOUND` | 존재하지 않는 랏 참조 | — |
| `INVALID_QTY` | SPLIT 합계 ≠ 부모 수량, CONSUME 수량 > 보유 수량, qty ≤ 0 | 수량 보존 법칙 |
| `LOT_NOT_USABLE` | stage가 IN_STOCK이 아니거나 quality가 OK/RELEASED가 아닌 랏을 SPLIT·MERGE·CONSUME·SHIP | **Hold된 랏은 쓸 수 없다** |
| `DUPLICATE_ID` | 이미 있는 ID로 랏 생성 | 고유 식별 (ISO 9001 8.5.2) |

---

## 4. API Specification

해당 없음. 백엔드와 외부 API가 없습니다. 모든 데이터는 `src/scenarios/`의 상수입니다.

---

## 5. UI/UX Design

### 5.1 Screen Layout (≥1024px: 2×2, 그 미만: 세로로 쌓음)

```
┌───────────────────────────────────────────────────────────────────┐
│ 🥚 계란 랏 시뮬레이터  [기본][A Merge][B 소비][C 잔량]   [🌙/☀️] │
│ 스텝 3/7 「출하」  [◀ 이전] [다음 ▶] [⟲ 처음부터]  (C만: 정책 토글) │
├────────────────────────────────┬──────────────────────────────────┤
│ 🏭 현장 뷰 (FloorView)          │ 🌳 족보 뷰 (GenealogyGraph)       │
│ ┌ 창고 ───────────────────────┐ │   [햇살농장]                      │
│ │ LOT-001-A 계란 15개 ⏸ HOLD  │ │       │ RECEIVE                  │
│ │ ● ● ● ● ●                   │ │   (LOT-001)                      │
│ │ ● 💀 ● ● ●                  │ │    ┌──┴──┐ SPLIT                 │
│ │ ● ● ● ● ●                   │ │ (001-A) (001-B)                  │
│ └─────────────────────────────┘ │           │ SHIP                 │
│ ┌ 🚚 행복마트 ────────────────┐ │       [행복마트]                  │
│ │ LOT-001-B 계란 15개          │ │                                  │
│ └─────────────────────────────┘ │                                  │
├────────────────────────────────┼──────────────────────────────────┤
│ 📖 해설 (ExplainPanel)          │ 📜 이벤트 로그 (EventLog)          │
│ [📘 ISO 공통] 상태 식별 …(툴팁)  │ 1. 햇살농장에서 LOT-001 30개 입고  │
│ Hold는 불량 확정이 아닙니다 …    │ 2. LOT-001을 15/15로 분할          │
│                                 │ 🚨 리콜 범위 (RecallSummary)       │
└────────────────────────────────┴──────────────────────────────────┘
```

### 5.2 User Flow

```
시나리오 탭 선택 → [다음]으로 스텝 진행
  → 인터랙션 스텝(계란 클릭 / 판정 선택)에서는 행동하기 전까지 [다음] 비활성
  → 포커스 스텝에서 그래프 하이라이트가 깊이 순서로 퍼짐 (TRACE_STEP_DELAY_MS 간격)
  → [이전]은 해당 스텝 이후의 사용자 이벤트를 버림
  → 탭을 바꾸면 그 시나리오의 스텝 1부터 시작
```

### 5.3 Component List

| Component | Location | Responsibility |
|-----------|----------|----------------|
| `App` | `src/App.tsx` | 레이아웃 조립, `useSimulator` 호출, props 주입 |
| `ScenarioTabs` | `src/components/ScenarioTabs.tsx` | 시나리오 4개 탭 |
| `StepControls` | `src/components/StepControls.tsx` | 스텝 제목·번호, 이전/다음/처음부터 |
| `PolicyToggle` | `src/components/PolicyToggle.tsx` | 카드 C의 KEEP_ID/NEW_ID 토글 |
| `ThemeToggle` | `src/components/ThemeToggle.tsx` | 다크(기본)/라이트 전환 버튼. 실제 적용·저장은 `state/theme.ts`(`readStoredTheme`, `applyTheme`), 초기 적용은 `main.tsx` |
| `ControlBar` | `src/components/ControlBar.tsx` | 시나리오 요약 + StepControls + (카드 C) PolicyToggle 묶음 |
| `GraphLegend` | `src/components/GraphLegend.tsx` | 족보 뷰 범례 (간선 모양, 하이라이트 색) |
| `FloorView` | `src/components/FloorView.tsx` | 창고·출하처별로 CONSUMED가 아닌 랏 그룹 표시 |
| `LotCard` | `src/components/LotCard.tsx` | 랏 ID·품목·수량·상태 배지 + EggGrid |
| `EggGrid` | `src/components/EggGrid.tsx` | 수량만큼 계란(제품은 "말이" 텍스트 칩. 🍳 이모지가 환경에 따라 🔍처럼 보여서 바꿈) 표시, 클릭 가능 여부, 불량 표시 |
| `GenealogyGraph` | `src/components/GenealogyGraph.tsx` | SVG 노드·간선, 하이라이트와 transition-delay |
| `ExplainPanel` | `src/components/ExplainPanel.tsx` | 해설 문장 + 배지 + 판정 버튼(인터랙션 스텝) |
| `Badge` | `src/components/Badge.tsx` | 📘 ISO / 📐 ISA-95 / 🏢 회사 정책 배지, hover·focus 시 근거 툴팁 |
| `EventLog` | `src/components/EventLog.tsx` | `describeEvent` 결과 목록, 최신 항목 강조 |
| `RecallSummary` | `src/components/RecallSummary.tsx` | 리콜 범위 (품목별 합계, 출하처, 농장) |
| `statusStyle` | `src/components/statusStyle.ts` | quality·kind별 Tailwind 클래스와 아이콘 매핑 (한 곳에서 관리) |

### 5.4 Page UI Checklist

#### 공통 헤더
- [ ] Tabs: 시나리오 4개 (기본 / A Merge / B 소비·변환 / C 잔량 ID 정책)
- [ ] Text: 현재 스텝 "n / 전체" + 스텝 제목
- [ ] Button: ◀ 이전 (첫 스텝에서 비활성)
- [ ] Button: 다음 ▶ (마지막 스텝, 또는 인터랙션 미완료 시 비활성 + 안내 문구)
- [ ] Button: ⟲ 처음부터
- [ ] Toggle: 🌙/☀️ 테마 (기본 다크)
- [ ] Toggle: 잔량 정책 KEEP_ID / NEW_ID (카드 C 탭에서만 표시)

#### 현장 뷰
- [ ] Group: 🏭 창고 / 🚚 출하처별 영역
- [ ] Card: 랏 ID, 품목명, 수량+단위
- [ ] Badge: 품질 상태 (OK 없음, ⏸ HOLD amber, ✕ 폐기 red, ✓ 출고 green, ↩ 반품 slate). 아이콘과 텍스트를 함께 표시
- [ ] Grid: 계란 수량만큼 원(30=6×5, 15=5×3), 제품은 "말이" 칩
- [ ] Egg: 불량 계란은 💀 + red 링
- [ ] Egg: 인터랙션 스텝에서 대상 랏의 계란은 pulse 강조 + 클릭 가능 (cursor-pointer, `button` 요소)

#### 족보 뷰
- [ ] Node: 농장(사각형, 농장명 + 코드), 랏(둥근 사각형, ID + 수량), 출하처(사각형)
- [ ] Node: 아직 생성되지 않은 노드는 숨김
- [ ] Node: CONSUMED 랏은 흐리게 (opacity) — 사라진 게 아니라 "족보에 남음"
- [ ] Edge: 종류별 스타일 (SPLIT·MERGE 실선, CONSUME 파선, REMAINDER 점선, RECEIVE·SHIP 회색) + 라벨
- [ ] Highlight: DEFECT red, BACKWARD amber, FORWARD amber. 깊이 × `TRACE_STEP_DELAY_MS` 지연
- [ ] Highlight 역할 기호: 노드 왼쪽 위에 "● 시작 / ▲ 역추적 / ▼ 정추적" (색만으로 구분하지 않기)
- [ ] Legend: 간선·색상 범례

#### 해설·로그
- [ ] Text: 스텝 해설 (2문장 이하)
- [ ] Badge: 📘 ISO 공통 / 📐 ISA-95 / 🏢 회사 정책 (ISA-95는 ISO와 다른 표준 계열이라 아이콘을 구분). 툴팁에 근거 문장
- [ ] Buttons: 판정 3개 (폐기 / 선별 후 출고 / 반품) — 판정 스텝에서만
- [ ] List: 이벤트 로그 (번호 + 문장), 최신 항목 강조
- [ ] Panel: 리콜 범위 — 품목별 합계("계란 30개"), 영향 랏 목록, 출하처 수, 농장 목록 (RECALL 포커스 이후 표시)

### 5.5 시나리오 스크립트

배지 표기: 📘I = ISO 공통, 📘A = ISA-95, 🏢 = 회사 정책

#### 기본 시나리오 (FR-01~07)

| # | 제목 | 이벤트 / 인터랙션 | 포커스 | 배지·근거 |
|---|---|---|---|---|
| 1 | 입고 | RECEIVE 햇살농장(A1234) → LOT-001 계란 30 | — | 📘I 식별: ISO 9001 8.5.2 "출력물을 식별하기 위해 적절한 수단을 사용" |
| 2 | 쪼개기 | SPLIT LOT-001 → LOT-001-A 15, LOT-001-B 15 | — | 📘A Sublot·계보 / 🏢 몇 개로 쪼갤지는 회사가 정함 |
| 3 | 출하 | SHIP LOT-001-B → 행복마트 | — | 📘I 추적성 = 이력·적용·위치 (ISO 9000 3.6.13) |
| 4 | 상한 계란 발견 | 인터랙션 CLICK_DEFECT(LOT-001-A) → DEFECT_FOUND + HOLD [A] | — | 📘I 상태 식별 (8.5.2) / Hold ≠ 불량 확정 |
| 5 | 역추적 | — | BACKWARD from A | 📘I ISO 22005 한 단계 뒤(One step back) |
| 6 | 정추적·리콜 범위 | HOLD [LOT-001-B] (마트 판매 중지) | RECALL from A | 📘I 한 단계 앞(One step forward) / 🏢 리콜 깊이는 회사 정책 |
| 7 | 판정 | 인터랙션 CHOOSE_DISPOSITION → DISPOSITION [A, B] | — | 📘I ISO 9001 8.7 부적합 출력물 관리 / 🏢 판정 기준·권한은 회사 정책 |

#### 카드 A: Merge (FR-08)

| # | 제목 | 이벤트 / 인터랙션 | 포커스 | 배지 |
|---|---|---|---|---|
| 1 | 두 농장 입고 | RECEIVE 햇살농장 → LOT-001 30, 푸른농장(B5678) → LOT-002 30 | — | 📘I |
| 2 | 각각 쪼개기 | SPLIT 001 → 001-A/001-B, 002 → 002-A/002-B | — | 📘A |
| 3 | 반판 합치기 | MERGE [001-B, 002-A] → LOT-M01 30. SHIP 001-A → 행복마트, 002-B → 한빛마트 | — | 🏢 Merge 허용 여부는 회사 정책 |
| 4 | 상한 계란 | CLICK_DEFECT(LOT-M01) → HOLD [M01] | — | 📘I |
| 5 | 역추적 | — | BACKWARD from M01 → **농장 2곳** | 📘I |
| 6 | 리콜 범위 | HOLD [001-A, 002-B] | RECALL from M01 → **계란 60개, 매장 2곳** | 🏢 "Merge가 없었다면 30개" |
| 7 | 회사들의 선택 | — | — | 🏢 Merge 금지 / 같은 농장끼리만 / 허용 + 구성 비율 기록 |

#### 카드 B: 소비·변환 (FR-09)

| # | 제목 | 이벤트 / 인터랙션 | 포커스 | 배지 |
|---|---|---|---|---|
| 1 | 입고·쪼개기·출하 | RECEIVE → SPLIT 15/15 → SHIP 001-B → 행복마트 | — | 📘I |
| 2 | 계란말이 생산 | CONSUME [001-A 15] → PRD-001 계란말이 5줄 | — | 📘A 자재 소비(Material Consumption), BOM |
| 3 | 제품 출하 | SHIP PRD-001 → 별빛편의점 | — | 📘I |
| 4 | 고객 클레임 | CLICK_DEFECT(PRD-001) → HOLD [PRD-001] | — | 📘I |
| 5 | 역추적 | — | BACKWARD from PRD-001 → 001-A → 001 → 햇살농장 | 📘I 공정을 통과해 원자재까지 |
| 6 | 리콜 범위 | HOLD [001-B] | RECALL → 계란 15개 + 계란말이 5줄, 2곳 | 🏢 품목이 바뀌어도 랏 연결은 유지 |

#### 카드 C: 잔량 ID 정책 (FR-10) — `buildRemainderScenario(policy)`

| # | 제목 | 이벤트 / 인터랙션 | 포커스 | 배지 |
|---|---|---|---|---|
| 1 | 입고·쪼개기 | RECEIVE → SPLIT 15/15 → SHIP 001-B → 행복마트 | — | 📘I |
| 2 | 7개만 사용 | CONSUME [001-A 7] → PRD-001 계란말이 2줄, 정책 적용 (KEEP: 001-A = 8 / NEW: 001-A-R1 = 8) | — | 🏢 잔량 ID 정책 |
| 3 | 두 정책 비교 | — | — | 🏢 KEEP: 그래프가 단순하지만 "001-A는 몇 개?"에 시점이 필요 / NEW: 노드가 늘지만 ID별 수량이 변하지 않음 |
| 4 | 제품 불량 | CLICK_DEFECT(PRD-001) → HOLD [PRD-001] | — | 📘I |
| 5 | 리콜 범위 | HOLD [잔량 랏, 001-B] | RECALL from PRD-001 | 🏢 범위는 같고 기록 단위가 다름 |

- 정책을 토글하면 시나리오를 다시 만들고, 현재 스텝 번호는 유지합니다(인터랙션 이벤트도 다시 적용).
- 그래프 좌표는 시나리오(또는 정책)별로 `layout: Record<NodeId, {x, y}>`에 고정합니다.

### 5.6 Scenario 타입 구조

```typescript
type BadgeKind = 'ISO' | 'ISA95' | 'COMPANY'
type Explain = { text: string; badges: { kind: BadgeKind; label: string; ref: string }[] }
type Interaction =
  | { type: 'CLICK_DEFECT'; lotId: NodeId; holdLotIds: NodeId[] }
  | { type: 'CHOOSE_DISPOSITION'; lotIds: NodeId[] }
type Step = { id: string; title: string; events: LotEvent[]; explain: Explain; focus?: Focus; interaction?: Interaction }
type Scenario = { id: ScenarioId; title: string; summary: string; steps: Step[]; layout: Record<NodeId, { x: number; y: number }> }
```

### 5.7 useSimulator 훅 (반환 구조)

| 필드 | 설명 |
|---|---|
| `scenario`, `step`, `stepIndex`, `stepCount` | 현재 위치 |
| `state: SimState` | `replay` 결과 (`useMemo`) |
| `highlight`, `recall` | 포커스 기반 파생값 |
| `isInteractionPending` | 인터랙션 스텝에서 아직 행동하지 않았는지 |
| `next()`, `prev()`, `reset()`, `selectScenario(id)` | 이동 |
| `clickEgg(lotId, slot)`, `chooseDisposition(decision)` | 인터랙션 → `userEvents[stepIndex]`에 기록 |
| `policy`, `setPolicy(p)` | 카드 C 전용 |
| `error: string \| null` | `DomainError` 메시지 (시나리오 무결성 테스트로 사전 차단하지만 방어적으로 표시) |

---

## 6. Error Handling

### 6.1 Error Code Definition

| Code | Message (사용자 표시) | Cause | Handling |
|------|---------|-------|----------|
| `LOT_NOT_FOUND` | "랏 {id}을(를) 찾을 수 없습니다" | 시나리오 데이터 오류 | 훅에서 catch → 화면 상단 오류 배너 + 빈 상태 (아래 참고) |
| `INVALID_QTY` | "수량이 맞지 않습니다 ({detail})" | 시나리오 데이터 오류 | 같음 |
| `LOT_NOT_USABLE` | "{id}는 {상태} 상태라 사용할 수 없습니다" | 시나리오 데이터 오류 | 같음 |
| `DUPLICATE_ID` | "랏 ID {id}가 이미 있습니다" | 시나리오 데이터 오류 | 같음 |

### 6.2 Error Format

`DomainError extends Error { code: DomainErrorCode }`. 세부 내용은 message에 담는다. 오류가 나면 빈 상태와 배너를 보여준다("마지막 정상 상태 유지"보다 단순하다. 오류는 시나리오 데이터 결함이라 사용자가 복구할 일이 아니다). 정상 흐름에서는 발생하지 않아야 하며, `scenarios.test.ts`가 모든 시나리오 × 모든 스텝 × (C는 정책 2가지)의 재생을 검증합니다.

---

## 7. Security Considerations

- [x] 외부 입력 없음 (시나리오는 상수, 사용자 입력은 클릭뿐)
- [x] `dangerouslySetInnerHTML` 사용 금지
- [x] 인증·네트워크·시크릿 없음
- [ ] localStorage 접근은 try/catch (프라이빗 모드 대비)

---

## 8. Test Plan

### 8.1 Test Scope

| Type | Target | Tool | Phase |
|------|--------|------|-------|
| L0: Domain Unit | `applyEvent`, `trace*`, `computeRecallScope` | Vitest | Do |
| L0: Scenario Integrity | 모든 시나리오·스텝 재생 무오류 | Vitest | Do |
| L1: API | 해당 없음 | — | — |
| L2: UI Action | 버튼·계란 클릭·토글 | Playwright MCP (수동 실행 + 스크린샷) | Do / Check |
| L3: E2E | 시나리오 4개 처음부터 끝까지 | Playwright MCP | Check |

### 8.2 L0: Domain Unit Test Scenarios

| # | 대상 | 케이스 | 기대 결과 |
|---|---|---|---|
| 1 | applyEvent | SPLIT 합계 ≠ 부모 수량 | `INVALID_QTY` |
| 2 | applyEvent | HOLD된 랏을 SHIP | `LOT_NOT_USABLE` |
| 3 | applyEvent | 같은 ID로 RECEIVE 두 번 | `DUPLICATE_ID` |
| 4 | applyEvent | SPLIT 후 부모 | stage CONSUMED, 간선 2개 |
| 5 | traceBackward | 001-A에서 시작 | [001 (깊이 1), FARM-A (깊이 2)] |
| 6 | traceForward | 001에서 시작 | 001-A, 001-B, 행복마트 포함 |
| 7 | computeRecallScope | 기본 시나리오, 001-A에서 시작 | 영향 랏 {001-A, 001-B}, 계란 30, 출하처 1 |
| 8 | computeRecallScope | Merge, M01에서 시작 | 농장 2, 영향 랏 {001-A, M01, 002-B}, 계란 60, 출하처 2 |
| 9 | traceBackward | 소비, PRD-001에서 시작 | 001-A → 001 → FARM-A |
| 10 | computeRecallScope | 잔량 KEEP_ID, PRD-001에서 시작 | 영향 랏 {001-A(8), PRD-001(2줄), 001-B(15)}, 계란 23개 |
| 11 | computeRecallScope | 잔량 NEW_ID, PRD-001에서 시작 | 영향 랏 {001-A-R1(8), PRD-001(2줄), 001-B(15)}, 001-A는 CONSUMED라 제외, 계란 23개 (KEEP과 동일) |
| 12 | applyEvent | DISPOSITION REWORK | quality RELEASED, 불량 있는 랏 qty −1 |

### 8.3 L2: UI Action Test Scenarios

| # | Action | Expected Result |
|---|---|---|
| 1 | 첫 로드 | 다크모드, 기본 탭, 스텝 1, 이전 비활성 |
| 2 | 다음 ×3 | 창고에 001-A, 행복마트에 001-B |
| 3 | 스텝 4에서 다음 | 비활성 + "상한 계란을 클릭하세요" 안내 |
| 4 | 001-A 계란 클릭 | 💀 표시, 001-A ⏸ HOLD, 다음 활성 |
| 5 | 스텝 6 | 그래프 하이라이트, 리콜 범위 "계란 30개 · 출하처 1곳" |
| 6 | 판정 "폐기" | 두 랏 ✕ 폐기, 로그에 기록 |
| 7 | 이전 | 판정 이벤트가 사라짐 |
| 8 | 테마 토글 | 라이트로 전환, 텍스트 대비 유지 |
| 9 | 카드 C 정책 토글 | 그래프 노드 001-A-R1 나타남/사라짐 |

### 8.4 L3: E2E Scenario

| # | Scenario | Success Criteria |
|---|---|---|
| 1 | 기본 7스텝 완주 | 콘솔 에러 0, 모든 스텝 스크린샷 |
| 2 | 카드 A 완주 | 리콜 "계란 60개 · 2곳", 농장 2곳 하이라이트 |
| 3 | 카드 B 완주 | 계란말이 → 농장 경로 하이라이트 |
| 4 | 카드 C 양쪽 정책 | 두 정책의 그래프 차이 스크린샷 |
| 5 | 반응형 | 768px에서 세로로 쌓임, 가로 스크롤 없음 |

### 8.5 Seed Data

시나리오 상수가 곧 시드입니다 (농장 2곳, 출하처 3곳: 행복마트·한빛마트·별빛편의점).

---

## 9. Clean Architecture

### 9.1 Layer Structure

| Layer | Responsibility | Location |
|-------|---------------|----------|
| **Presentation** | 컴포넌트, 스타일 매핑 | `src/components/`, `src/App.tsx` |
| **Application** | 스텝 진행, 사용자 이벤트, 파생값 | `src/state/useSimulator.ts` |
| **Domain** | 타입, 이벤트 적용, 그래프 탐색, 이벤트 문장 | `src/domain/` |
| **Data** | 시나리오 정의 (상수) | `src/scenarios/` |

### 9.2 Import Rules

| From | Can Import | Cannot Import |
|------|-----------|---------------|
| components | state(훅 반환 타입, theme), domain(타입·상수·라벨), scenarios/types(타입·상수만) | scenarios 데이터(`getScenario`, `SCENARIO_TABS` 등). 탭 목록은 훅의 `tabs`로 받음 |
| state | scenarios, domain | components |
| scenarios | domain(타입·상수) | state, components, React |
| domain | 없음 | 전부 |

---

## 10. Coding Convention Reference

| Item | Convention |
|------|-----------|
| 컴포넌트 | PascalCase.tsx, 함수 컴포넌트, props는 `type XxxProps` |
| 도메인 파일 | camelCase.ts (`applyEvent.ts`, `trace.ts`) |
| 상수 | UPPER_SNAKE_CASE + `as const` (`LOT_QUALITY`, `TRACE_STEP_DELAY_MS = 300`, `WIDE_TRAY_COLUMNS`/`DEFAULT_COLUMNS`) |
| 타입 | `type` 사용 (interface 금지), 상수에서 유니온 파생 (`typeof X[keyof typeof X]`) |
| 랏 ID | `LOT-001`, `LOT-001-A`, `LOT-M01`, `PRD-001`, `LOT-001-A-R1` |
| 노드 ID | 농장 `FARM-A`, 출하처 `DEST-HAPPY` 등 |
| 상태 관리 | `useState` + `useMemo` (재생은 순수 함수라 reducer 불필요) |
| 에러 | `DomainError`를 던지고 훅에서 catch |
| 스타일 | Tailwind, `dark:` variant, 상태 색은 `statusStyle.ts` 한 곳에서 |

---

## 11. Implementation Guide

### 11.1 File Structure

```
lot-exam/
├── package.json, vite.config.ts, tsconfig*.json, index.html
├── src/
│   ├── main.tsx, App.tsx, index.css
│   ├── domain/
│   │   ├── types.ts          # 상수(as const) + 타입 + DomainError
│   │   ├── applyEvent.ts     # applyEvent, replay
│   │   ├── trace.ts          # traceBackward/Forward, computeRecallScope, computeHighlight
│   │   ├── describe.ts       # describeEvent
│   │   └── domain.test.ts
│   ├── scenarios/
│   │   ├── types.ts          # Scenario, Step, Explain, Interaction, Focus
│   │   ├── common.ts         # 농장·출하처 상수, 근거 문구(ref) 상수
│   │   ├── basic.ts, merge.ts, consume.ts, remainder.ts
│   │   ├── interaction.ts    # buildInteractionEvents (클릭·판정 → 도메인 이벤트)
│   │   ├── playback.ts       # collectEvents, findActiveFocus, dropUserEventsAfter (React 무관 재생 규칙)
│   │   ├── index.ts          # SCENARIO_TABS, getScenario(id, policy)
│   │   └── scenarios.test.ts
│   ├── state/
│   │   ├── useSimulator.ts
│   │   └── theme.ts          # 테마 읽기/적용 (localStorage try/catch, 기본 다크)
│   └── components/           # §5.3 목록 (+ statusStyle.ts: 상태별 색·아이콘·라벨)
```

### 11.2 Implementation Order

1. [ ] 셋업: Vite React-TS, Tailwind(다크 class 전략), Vitest, `pnpm typecheck` 스크립트
2. [ ] `domain/types.ts` → `applyEvent.ts` → `trace.ts` → `describe.ts` + `domain.test.ts` (§8.2 #1~12)
3. [ ] `scenarios/*` + `scenarios.test.ts` (전 스텝 재생 무오류)
4. [ ] `state/useSimulator.ts`
5. [ ] 컴포넌트: ThemeToggle → ScenarioTabs/StepControls → LotCard/EggGrid/FloorView → GenealogyGraph → ExplainPanel/Badge → EventLog/RecallSummary → PolicyToggle
6. [ ] `pnpm typecheck && pnpm test && pnpm build` 에러 0
7. [ ] dev 서버 + Playwright MCP로 §8.3·§8.4 검증, 스크린샷

> 라이브러리 버전(Vite, Tailwind v4 여부, Vitest)은 Do 단계 시작 시 context7로 최신 설정 방법을 확인하고 정합니다. Tailwind v4라면 다크 class 전략에 `@custom-variant` 설정이 필요합니다.

### 11.3 Session Guide

#### Module Map

| Module | Scope Key | Description | Estimated Turns |
|--------|-----------|-------------|:---------------:|
| 프로젝트 셋업 + 테마 | `module-1` | Vite, Tailwind, Vitest, ThemeToggle, 빈 레이아웃 | 8-12 |
| 도메인 + 단위 테스트 | `module-2` | types, applyEvent, trace, describe, 테스트 12개 | 15-20 |
| 시나리오 4종 + 무결성 테스트 | `module-3` | basic, merge, consume, remainder | 12-18 |
| 훅 + UI 컴포넌트 | `module-4` | useSimulator, 컴포넌트 14개 | 25-35 |
| 화면 검증 | `module-5` | Playwright 스크린샷, 반응형, 다크·라이트 | 10-15 |

### 11.4 개발 환경 주의사항

- `vite.config.ts`의 `server.watch.ignored`에 `**/.bkit/**`와 `**/.playwright-mcp/**`를 둔다. bkit 훅이 도구 호출마다 `.bkit/runtime/*`에 기록하는데, 이를 감시하면 브라우저가 전체 새로고침되어 시뮬레이터 진행 상태가 사라진다. 2026-10-30에 window 마커와 navigation type 실험으로 확인했다.
- Windows에서 백그라운드 `pnpm dev`를 멈춘 뒤에도 vite node 프로세스가 포트를 쥐고 남을 수 있다. 재시작 전에 포트를 쥔 프로세스를 확인한다.

#### Recommended Session Plan

| Session | Phase | Scope | Turns |
|---------|-------|-------|:-----:|
| Session 1 | Plan + Design | 전체 | 완료 |
| Session 2 | Do | `--scope module-1,module-2` | 25-30 |
| Session 3 | Do | `--scope module-3,module-4` | 40-50 |
| Session 4 | Do + Check | `--scope module-5` + analyze | 25-35 |

---

## Version History

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 0.1 | 2026-10-30 | Initial draft (Option C 선택, 진행·품질 2축 상태, DAG 계보, 시나리오 스크립트 4종) | 준 / Ally |
| 0.2 | 2026-10-30 | 구현 동기화 (Gap 분석 §8 반영): 리콜 시점 고정, import 규칙 완화(scenarios/types), ControlBar·GraphLegend·playback·interaction 추가, 📐 ISA-95, "말이" 칩, 오류 폴백, 개발 환경 주의사항(§11.4) | Ally |
