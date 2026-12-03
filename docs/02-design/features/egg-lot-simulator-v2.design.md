# egg-lot-simulator-v2 Design Document

> **Summary**: 1차 구조(Option C) 위에 "번호를 붙이는 단위" 개념을 추가 — 낱개 번호(units), 껍데기 번호(shellCode), 용기(containerId), 원인별 리콜, 학습 콘텐츠(핵심 한 줄·용어 사전·업종표)
>
> **Project**: lot-exam
> **Version**: 0.2.0
> **Author**: Ally
> **Date**: 2026-10-30
> **Status**: Draft
> **Planning Doc**: [egg-lot-simulator-v2.plan.md](../../01-plan/features/egg-lot-simulator-v2.plan.md)
> **Base Design**: [egg-lot-simulator.design.md](egg-lot-simulator.design.md) v0.2 (이 문서는 차이만 기술)

---

## Context Anchor

| Key | Value |
|-----|-------|
| **WHY** | 1차 개념(쪼개기·합치기·소비·잔량) 위에 "번호를 붙이는 단위"라는 다음 개념을 초보자 눈높이로 쌓기 위해 |
| **WHO** | 준 본인 (MES 도메인 입문 단계). 1차 사용 후 "뭐 하는 건지 모르겠다"는 피드백 |
| **RISK** | 난각번호를 시리얼로 오해하게 만드는 것 → 난각번호는 같은 날·같은 농장이면 숫자가 같은 **묶음 표시**임을 명확히 |
| **SUCCESS** | 카드 D·G 동작 + 리콜 수치 테스트 고정, 전 카드 핵심 한 줄, 용어 사전 10개 이상, 업종 비교표, 1차 회귀 0 |
| **SCOPE** | 2차 = D, G, 핵심 한 줄, 용어 사전, 업종표 |

---

## 1. Overview

### 1.1 Design Goals

- 1차 리콜 계산(`computeRecallScope`)과 시그니처는 **그대로** 둔다. 원인을 고려하는 계산은 별도 함수로 추가해 회귀 위험을 없앤다.
- 낱개 번호는 "랏 + 번호 목록"으로 표현한다. 랏 구조와 족보 그래프는 바뀌지 않는다.
- 용기는 랏의 위치 속성이다. 용기 이동은 **계보 간선을 만들지 않는다**. 이것이 카드 G의 핵심 메시지와 그대로 일치한다.
- 학습 콘텐츠(용어·업종)는 `src/content/` 데이터로 두고 컴포넌트는 표시만 한다.

### 1.2 Design Principles

- 1차 원칙 유지: domain은 React 무의존, 이벤트 재생, 상수 `as const`
- 파일 300줄 제한 때문에 `applyEvent.ts`를 역할별 파일로 나눈다

---

## 2. Architecture Options

| Criteria | A: Minimal | B: Clean | C: Pragmatic (선택) |
|---|:-:|:-:|:-:|
| 접근 | 시나리오에 결과 숫자 하드코딩 | 시리얼·용기를 독립 엔티티 + 별도 그래프 | 랏 필드 확장 + 원인별 리콜 함수 + 콘텐츠 데이터 분리 |
| 테스트로 수치 고정 | 불가 | 가능 | 가능 |
| 1차 영향 | 없음 | 큼 (그래프 재작성) | 작음 (필드 추가) |
| 공수 | 적음 | 큼 | 보통 |

**Selected: C** — 학습 수치를 도메인 테스트로 고정할 수 있고, 1차 구조를 거의 건드리지 않는다. (사용자가 질문 없이 진행을 요청하여 1차와 같은 기준으로 선택)

### 2.1 Data Flow 변경점

```
useSimulator
  options = { remainderPolicy, tracking, cause }   ← 1차 policy를 일반화
  scenario = getScenario(id, options)
  focus(RECALL)에 cause가 있으면 → computeRecallForCause(state, lotId, cause)
                           없으면 → computeRecallScope (1차 그대로) + precision 'LOT'
  step.compare === 'CONTAINER' (이후 스텝 유지) → traceByContainer(state, lotId)
```

---

## 3. Data Model 변경

### 3.1 상수 추가

| 이름 | 값 | 의미 |
|---|---|---|
| `TRACKING` | `LOT` / `SERIAL` | 카드 D 번호 방식: 묶음(껍데기 번호만) / 낱개(시리얼) |
| `CAUSE` | `FARM_FEED` / `WASHER_FAULT` | 카드 D 원인: 농장 사료(랏 전체) / 세척기 20분 고장(일부 알) |
| `RECALL_PRECISION` | `LOT` / `UNIT` | 리콜 범위를 묶음으로 잡았나, 낱개로 특정했나 |
| `EVENT_TYPE.LOAD_CONTAINER` | — | 랏을 판(용기)에 담기·옮겨 담기 |
| `DOMAIN_ERROR_CODE.CONTAINER_OCCUPIED` | — | 다른 랏이 담긴 판에 또 담으려 함 |
| `BADGE_KIND.LAW` | — | ⚖️ 법규 (난각 표시 등) |

### 3.2 타입 변경

| 타입 | 변경 |
|---|---|
| `Lot` | `shellCode: string \| null` (껍데기 번호, 분할 시 상속), `units: string[]` (낱개 번호, 비어 있으면 미추적), `containerId: NodeId \| null` |
| `SimState` | `containerLog: { containerId, lotId }[]` (용기 이력. 계보 간선과 별개) |
| `ReceiveEvent` | `shellCode?`, `serials?` (있으면 길이 = qty) |
| `LoadContainerEvent` | `{ type: 'LOAD_CONTAINER'; lotId; containerId }` |
| `RecallCause` | `{ kind: 'LOT_ROOT' } \| { kind: 'UNITS'; serials: string[] }` |
| `RecallScope` | `precision`, `unitDetail: { lotId, serials }[]`, `fallback: boolean` (낱개 원인이지만 번호가 없어 묶음으로 잡은 경우) 추가 |
| `Focus` | `cause?: RecallCause` 추가 |
| `ContainerTraceResult` | `{ containerIds: NodeId[]; lotIds: NodeId[] }` |
| `Interaction` (CLICK_DEFECT) | `allowedSlots?: number[]` — 클릭할 수 있는 칸 제한. 카드 D에서 불량 알이 세척기 고장 범위(11~15번 칸) 안에 있어야 이야기가 맞기 때문 (구현 중 추가) |

### 3.3 낱개 번호 규칙

| 이벤트 | units 처리 |
|---|---|
| RECEIVE | `serials`를 그대로 저장 (없으면 `[]`) |
| SPLIT | 앞에서부터 각 파트 수량만큼 순서대로 나눔 |
| MERGE | 부모 순서대로 이어 붙임 |
| CONSUME | 앞에서부터 소비. KEEP_ID는 남은 번호 유지, NEW_ID는 잔량 랏으로 이동 |
| DISPOSITION REWORK | 불량 칸의 번호를 제거 |

### 3.4 도메인 함수 추가

| 함수 | 시그니처 | 동작 |
|---|---|---|
| `computeRecallForCause` | `(state, lotId, cause) => RecallScope` | LOT_ROOT → 1차 계산 + precision LOT. UNITS → 소진되지 않은 랏 중 해당 번호를 가진 랏만 모아 낱개 범위(precision UNIT). 번호를 추적하지 않는 상태면 1차 계산으로 대체(`fallback: true`) |
| `traceByContainer` | `(state, lotId) => ContainerTraceResult` | 이 랏이 거친 판들 → 그 판들을 거친 모든 랏 (판 번호로 추적했을 때의 **오답** 계산용) |

### 3.5 파일 분리 (300줄 제한)

| 파일 | 내용 |
|---|---|
| `domain/guards.ts` | `getLot`, `assertUsable`, `assertNewLotId`, `assertPositive`, `newLot`, `withLots` |
| `domain/applyEvent.ts` | `applyEvent` 분배, `replay`, `createEmptyState`, RECEIVE/SPLIT/MERGE/SHIP |
| `domain/applyConsume.ts` | CONSUME, 잔량 정책 |
| `domain/applyQuality.ts` | DEFECT_FOUND, HOLD, DISPOSITION |
| `domain/applyContainer.ts` | LOAD_CONTAINER |
| `domain/trace.ts` | 1차 + `traceByContainer` |
| `domain/recallByCause.ts` | `computeRecallForCause` |

---

## 4. API Specification

해당 없음 (백엔드 없음).

---

## 5. UI/UX Design

### 5.1 Layout 변경

```
헤더: 탭 6개 (기본 / A / B / C / D. 낱개 번호 / G. 계란판 ≠ 랏) + 테마
ControlBar: 💡 이 카드에서 배우는 것 (항상 표시, 강조)
            요약 + 스텝 컨트롤 + 카드별 토글 (C: 잔량 정책 / D: 번호 방식 + 원인)
2×2 패널 (1차 그대로) — RecallSummary에 정밀도·낱개 상세, 카드 G 비교 패널 추가
하단 전체 폭: 📚 용어 사전 (접힘) / 🏭 업종별로 보면? (접힘)
```

### 5.2 Component 변경

| Component | 변경 |
|---|---|
| `OptionToggle` (신규, `PolicyToggle` 대체) | 라벨 + 선택지 목록 + 값. 카드 C·D 토글 3개에 재사용 |
| `ControlBar` | 핵심 한 줄 배너, 카드별 토글 |
| `LotCard` | 🧺 판 번호 칩, 번호 줄 (껍데기 번호 "모든 알 동일" / 낱개 번호 범위) |
| `EggGrid` | `markedSlots`: 낱개 리콜 대상 알에 노란 테두리, `clickableSlots`: 클릭 가능 칸 제한, `eggLabels`: 알에 마우스를 올리면 낱개/껍데기 번호 표시 (구현 중 추가) |
| `RecallSummary` | 정밀도 줄 (낱개로 특정 / 묶음 전체 / 번호가 없어 묶음으로 대체), 낱개 상세 |
| `ContainerCompare` (신규) | ❌ 판 번호로 추적 vs ✅ 랏 번호로 추적, 나란히 |
| `GlossaryPanel` (신규) | `<details>` 접힘, 용어마다 🟢/🔵 + 관련 카드 |
| `IndustryTable` (신규) | `<details>` 접힘, "일반적인 경향" 안내 + 4×5 표, 모바일은 표 가로 스크롤 |
| `LearningPanels` (신규) | 용어 사전 + 업종표 묶음 |

### 5.3 Page UI Checklist (2차 추가분)

- [ ] 💡 핵심 한 줄: 6개 시나리오 모두
- [ ] 카드 D 토글 2개: 번호 방식(묶음 번호 / 낱개 번호), 원인(농장 사료 / 세척기 20분 고장)
- [ ] 카드 D 랏 카드: 묶음 모드 "껍데기 번호 1030 A1234 2 · 모든 알 동일", 낱개 모드 "낱개 번호 S-001-11 ~ S-001-25"
- [ ] 카드 D 리콜 정밀도 줄 + 낱개 모드에서 대상 알 노란 테두리
- [ ] 카드 G 랏 카드 🧺 판 번호, 옮겨 담기 후 변경
- [ ] 카드 G 비교 패널: ❌ 판 번호 추적 (계란 60개, 한빛마트 포함) / ✅ 랏 번호 추적 (계란 30개)
- [ ] 이벤트 로그: "판 담기: LOT-001 → 🧺 T-07"
- [ ] 용어 사전 12개 이상, 업종표 4행

### 5.4 시나리오 스크립트

#### 카드 D: 낱개 번호 vs 묶음 번호 — `buildSerialScenario(tracking, cause)`

번호: 낱개 모드에서 `S-001-01` ~ `S-001-30`. 분할 후 A = 01~15, B = 16~30. 세척기 고장 대상 = **11~18** (A에 5알, B에 3알).

| # | 제목 | 이벤트 / 인터랙션 | 포커스 | 배지 |
|---|---|---|---|---|
| 1 | 입고: 껍데기 번호 | RECEIVE (shellCode `1030A12342`, 낱개 모드면 serials) | — | ⚖️ 난각 표시, 📘 고유 식별 |
| 2 | 쪼개기·출하 | SPLIT 15/15, SHIP B → 행복마트 | — | 📐 Sublot |
| 3 | 불량 발견 | CLICK_DEFECT(A) → HOLD A | — | 📘 상태 식별 |
| 4 | 원인과 리콜 범위 | HOLD B | RECALL from A, cause = 토글 | 🏢 원인 판단 |
| 5 | 정리: 누가 시리얼을 쓰나 | — | (유지) | 🏢 시리얼 비용 |

기대 결과 (테스트로 고정):

| 번호 방식 \ 원인 | 농장 사료 | 세척기 20분 고장 |
|---|---|---|
| 묶음 번호 | 30개 (묶음) | 30개 (번호가 없어 묶음으로 대체) |
| 낱개 번호 | 30개 (묶음) | **8개** (낱개 특정, 창고 5 + 행복마트 3) |

#### 카드 G: 계란판 ≠ 랏 — `containerScenario`

| # | 제목 | 이벤트 / 인터랙션 | 비고 |
|---|---|---|---|
| 1 | 입고: 판에 담기 | RECEIVE LOT-001(햇살), LOAD → T-01 | 🧺 T-01 |
| 2 | 옮겨 담기 | LOAD LOT-001 → T-07 | 판 번호만 바뀜, 족보 변화 없음 |
| 3 | 빈 판 재사용 | RECEIVE LOT-002(푸른, 1031), LOAD → T-01 | 같은 판에 다른 랏 |
| 4 | 출하 | SHIP LOT-002 → 한빛마트 | |
| 5 | 불량 발견 | CLICK_DEFECT(LOT-001) → HOLD | |
| 6 | 판 번호 vs 랏 번호 | focus RECALL from LOT-001, compare CONTAINER | ❌ 60개·한빛마트 / ✅ 30개 |

#### 핵심 한 줄 (Scenario.takeaway)

| 시나리오 | 핵심 한 줄 |
|---|---|
| 기본 | 쪼개면 형제가 생긴다 — 문제 하나가 형제 랏까지 번진다 |
| A | 합치면 부모가 늘어난다 — 원인 후보와 리콜 범위가 함께 커진다 |
| B | 모양이 바뀌어도 소비 기록만 있으면 농장까지 거슬러 간다 |
| C | 잔량 ID 정책은 리콜 범위가 아니라 이름표를 바꾼다 |
| D | 낱개 번호는 원인이 '일부 알'일 때만 리콜을 줄인다 |
| G | 판은 그릇일 뿐 — 추적은 판 번호가 아니라 랏 번호로 |

---

## 6. Error Handling

1차와 동일. `CONTAINER_OCCUPIED` 추가: "판 {id}에 이미 {lotId}가 담겨 있습니다". RECEIVE의 `serials` 길이 ≠ qty → `INVALID_QTY`.

## 7. Security

변경 없음 (외부 입력 없음).

---

## 8. Test Plan

### 8.1 Domain Unit (신규)

| # | 케이스 | 기대 |
|---|---|---|
| V1 | LOAD_CONTAINER 후 랏 ID 그대로, containerId 변경, 계보 간선 수 변화 없음 | ✅ |
| V2 | 다른 랏이 담긴 판에 LOAD | `CONTAINER_OCCUPIED` |
| V3 | 옮겨 담아 빈 판은 다른 랏이 재사용 가능 | 오류 없음 |
| V4 | traceByContainer: LOT-001이 T-01·T-07을 거침, T-01을 LOT-002가 재사용 | lotIds = {LOT-001, LOT-002} |
| V5 | RECEIVE serials 길이 ≠ qty | `INVALID_QTY` |
| V6 | SPLIT 시 units가 순서대로 나뉨 (A = 01~15) | ✅ |
| V7 | 낱개 + 세척기 원인 → 8개, precision UNIT, 창고 5 + 행복마트 3 | ✅ |
| V8 | 묶음 + 세척기 원인 → 30개, fallback true | ✅ |
| V9 | 낱개 + 농장 원인 → 30개, precision LOT | ✅ |
| V10 | REWORK가 불량 칸 번호를 제거 | units 14개 |
| V11 | 분할 시 shellCode 상속 | ✅ |

### 8.2 Scenario Integrity

1차 무결성 테스트를 6개 시나리오 × 옵션 조합(C 2가지, D 4가지)으로 확장. 모든 시나리오에 takeaway가 있는지 확인. 1차 리콜 수치(30/60/15+5/23+2) 유지.

### 8.3 UI (Playwright 수동)

카드 D 4조합 리콜 숫자, 카드 G 비교 패널, 용어 사전·업종표 펼치기, 다크·라이트, 390px.

---

## 9. Clean Architecture

1차 §9 그대로 + `src/content/`(학습 콘텐츠 데이터): components만 import, domain·scenarios를 import하지 않음 (`ScenarioId` 타입만 예외).

## 10. Conventions

1차 + Plan §8 (판 `T-01`, 낱개 `S-001-07`, 껍데기 번호 `1030A12342` → 화면 `1030 A1234 2`).

---

## 11. Implementation Guide

### 11.1 File Structure (추가·변경)

```
src/domain/   guards.ts, applyEvent.ts, applyConsume.ts, applyQuality.ts, applyContainer.ts,
              trace.ts(+traceByContainer), recallByCause.ts, types.ts, describe.ts, domain.test.ts, v2.test.ts
src/scenarios/ serial.ts, container.ts (+ 기존 4종에 takeaway), common.ts(+배지·헬퍼), index.ts(options)
src/content/  glossary.ts, industries.ts
src/components/ OptionToggle, ContainerCompare, GlossaryPanel, IndustryTable, LearningPanels (+ 기존 수정)
```

### 11.2 Implementation Order

1. [ ] 도메인 파일 분리 (동작 변경 없이) → 기존 39개 테스트 통과 확인
2. [ ] 도메인 확장 (units, shellCode, container, recallByCause) + v2 테스트
3. [ ] 시나리오 D·G + takeaway + options, 무결성 테스트 확장
4. [ ] 훅 options 일반화, 컴포넌트
5. [ ] 콘텐츠 (용어 사전, 업종표)
6. [ ] typecheck·test·build·lint, Playwright 검증

### 11.3 Session Guide

| Module | Scope Key | Description |
|---|---|---|
| 도메인 분리·확장 | `module-1` | 11.2 #1~2 |
| 시나리오·훅·UI | `module-2` | 11.2 #3~4 |
| 콘텐츠·검증 | `module-3` | 11.2 #5~6 |

사용자 요청으로 한 세션에서 연속 진행.

---

## Version History

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 0.1 | 2026-10-30 | Initial draft (Option C, 1차 설계의 차분) | Ally |
| 0.2 | 2026-10-30 | 구현 동기화: `allowedSlots`, `clickableSlots`, `eggLabels`, RecallSummary 낱개 수량 표시 | Ally |
