# egg-lot-simulator Planning Document

> **Summary**: 계란 30구 판을 쪼개고 합치고 소비하면서 MES 랏(Lot)의 식별·상태·양방향 추적을 눈으로 익히는 React 한 페이지 시뮬레이터 (MVP 1차)
>
> **Project**: lot-exam
> **Version**: 0.1.0
> **Author**: 준 (with Ally)
> **Date**: 2026-10-30
> **Status**: Draft
> **Roadmap**: [docs/ROADMAP.md](../../ROADMAP.md)

---

## Executive Summary

| Perspective | Content |
|-------------|---------|
| **Problem** | MES 랏 개념은 회사마다 용어와 규칙이 달라, 표준이 요구하는 것과 회사가 정한 것을 구분하기 어렵다. 글로 읽어서는 Split과 Merge 뒤의 추적 범위가 머리에 그려지지 않는다. |
| **Solution** | 계란판을 비유로 쓰는 인터랙티브 시뮬레이터. 이벤트 로그로 상태를 관리하고 DAG 계보 그래프를 그려서, 상한 계란 하나를 클릭하면 역추적과 정추적이 시각적으로 퍼지게 한다. |
| **Function/UX Effect** | 왼쪽 현장 뷰(계란판), 오른쪽 족보 뷰(계보 그래프), 아래 이벤트 로그와 해설을 동시에 보여준다. 해설마다 "📘 ISO 공통 / 🏢 회사 정책" 배지와 근거 툴팁이 붙는다. |
| **Core Value** | 상한 계란 1개의 리콜 범위가 Split이면 30개, Merge면 농장 2곳으로 커지는 것을 직접 클릭해보며 체득한다. 이후 실제 MES(ISA-95 기반) 설계와 대화의 기준점이 된다. |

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

## 0. 개념 지도 (머리에 그리기용)

### 0.1 한 장 그림

```
 [농장 A] ──입고(Receive)──▶ ┌──────────── LOT-001 (30개) ────────────┐
  난각번호 xxxx-A1234-x       │ ● ● ● ● ● ● ● ● ● ● ● ● ● ● ● ...     │
                             └──────────────────┬──────────────────────┘
                                         쪼개기(Split)
                             ┌──────────────────┴──────────────────┐
                    LOT-001-A (15개)                      LOT-001-B (15개)
                    창고에 있음                            ──출하(Ship)──▶ [마트]
                         │
                 🥚💀 상한 계란 발견!
                         │
   ① A를 Hold(🟡)  →  ② 역추적: A → LOT-001 → 농장 A  (One step back)
                   →  ③ 정추적: LOT-001 → B → 마트 🟡  (One step forward)
                   →  ④ 리콜 범위 = 30개 · 매장 1곳  →  ⑤ 판정(폐기/선별/반품)
```

**핵심 깨달음:** 상한 계란은 A에서 나왔지만, **창고에 없는 B(이미 마트에 있음)가 진짜 문제**입니다. 정추적이 없으면 B를 놓칩니다.

### 0.2 용어 5개 (계란 ↔ MES)

| 계란 비유 | MES 용어 | 🟢 초딩용 | 🔵 개발자용 |
|---|---|---|---|
| 30구 한 판 | **Lot** (Material Lot) | 같은 날 같은 농장에서 온 계란 묶음에 붙인 이름표 | 동일 조건에서 생산/입고되어 동일하게 취급되는 수량 단위. ISA-95의 Material Lot |
| 15개짜리 반판 | **Sublot / Child Lot** | 큰 묶음을 나눈 작은 묶음. 이름표에 "엄마 이름"이 적혀 있음 | 부모 랏에서 Split된 자식. 부모 ID를 계보(Genealogy)에 기록 |
| 쪼개기·합치기 | **Split / Merge** | 나누기와 합치기 | 계보 그래프의 간선. Merge가 있으면 트리가 아니라 **DAG** |
| 노란불 | **Hold** | "잠깐 쓰지 마!" 표시. 아직 나쁜 건 아님 | 사용·출하를 막는 상태. 불량 확정(Rejected)과 다름 |
| 최종 결정 | **Disposition (판정)** | 버릴지, 골라서 쓸지, 돌려보낼지 정하기 | Hold를 해제하는 품질 결정. 폐기/선별(Rework·Sort)/반품 |

### 0.3 표준이 정하는 것 vs 회사가 정하는 것

| 구분 | 내용 | 앱 배지 |
|---|---|---|
| **표준 요구 (공통)** | 출력물을 식별한다 / 상태(검사 전·후, Hold)를 식별한다 / 추적성이 요구되면 고유 식별하고 기록을 남긴다 (ISO 9001:2015 8.5.2). 한 단계 앞과 한 단계 뒤를 추적한다 (ISO 22005) | 📘 ISO 공통 |
| **구조 표준 (MES)** | Material Lot / Sublot / 계보 모델 (ISA-95 = IEC 62264, ISO가 아니라 IEC 표준) | 📐 ISA-95 |
| **회사 정책 (다름)** | Merge 허용 여부, 랏 번호 체계, 잔량에 같은 ID를 유지할지 새 ID를 줄지, 판정 권한과 기준 | 🏢 회사 정책 |

> ISO 9001은 **"추적할 수 있어야 한다"는 결과만 요구**합니다. Split/Merge를 어떻게 하라는 규칙은 없습니다. 그래서 회사마다 다릅니다.

### 0.4 회사별 카드 A·B·C의 그림

```
A. Merge (합치기)                B. 소비·변환                  C. 잔량 ID 정책
농장A 반판 ─┐                   LOT-001-A (15개)              LOT-001-A (15개) → 7개 사용
            ├─▶ LOT-M01 (혼합)        │ 계란말이 공정                  │
농장B 반판 ─┘                         ▼                       ┌────┴────┐
상한 1개 → 농장 2곳 모두 의심   PRD-001 (계란말이 10개)       정책①: 8개도 LOT-001-A 유지
→ 영향 범위 커짐               원자재 랏 → 제품 랏 연결       정책②: 8개에 LOT-001-A-R1 새 ID
→ "Merge 금지" 회사 존재        (BOM 소비)                    → 기록 단위와 조회 결과가 달라짐
```

---

## 1. Overview

### 1.1 Purpose

MES의 랏 개념(식별, 상태, 계보, 양방향 추적)을 계란판 비유로 인터랙티브하게 체득한다. 표준 요구사항과 회사 정책의 경계를 구분하는 기준을 세운다.

### 1.2 Background

- 1인 기업으로 MES/제조 도메인 SI를 하려면 랏 추적 설계를 고객 회사별로 빠르게 파악해야 한다.
- 회사마다 용어(Lot/Batch/Heat/Sublot)와 규칙이 달라서, 공통 뼈대를 먼저 잡아야 차이가 보인다.

### 1.3 Related Documents

- Roadmap: `docs/ROADMAP.md`
- References: ISO 9001:2015 8.5.2·8.7, ISO 9000:2015 3.6.13 (추적성 정의), ISO 22005, EU 규정 178/2002 제18조 (One step back/forward), ISA-95 / IEC 62264-1
- 확신도: ISO 9001 8.5.2·ISO 22005·ISA-95 구조는 확인됨. ISO 22000:2018 추적성 조항 번호(8.3)는 원문 확인 권장 → 앱에는 22000 조항 번호를 표기하지 않음

---

## 2. Scope

### 2.1 In Scope (MVP 1차)

- [ ] 기본 시나리오 7스텝: 입고 → Split 15/15 → 출하 → 상한 계란 클릭·Hold → 역추적 → 정추적·리콜 범위 → 판정
- [ ] 카드 A: Merge (농장 2곳 반판 합치기 → 역추적 시 농장 2곳 하이라이트)
- [ ] 카드 B: 소비·변환 (원자재 랏 → 계란말이 제품 랏, 제품에서 농장까지 역추적)
- [ ] 카드 C: 잔량 ID 정책 (정책 ①/② 토글 → 계보 그래프 차이 비교)
- [ ] 3분할 화면: 현장 뷰 / 족보(DAG) 뷰 / 이벤트 로그 + 해설
- [ ] 📘/📐/🏢 배지 + 근거 툴팁
- [ ] 단계 진행 / 이전 / 처음부터 버튼 (이벤트 로그 기반 되돌리기)
- [ ] 다크모드 기본 + 라이트/다크 토글

### 2.2 Out of Scope (2차 이후)

- 카드 D(시리얼 vs 랏), E(연속공정·시간 랏), F(선별 판정 정책 비교), G(용기 ≠ 랏)
- 업종 비교 패널 (반도체/식품/제약/자동차)
- 사용자가 직접 Split 수량을 입력하는 자유 모드
- 백엔드, 저장(새로고침하면 초기화), 다국어

---

## 3. Requirements

### 3.1 Functional Requirements

| ID | Requirement | Priority | Status |
|----|-------------|----------|--------|
| FR-01 | 입고 시 농장 정보(이름, 농장코드 5자리)와 랏 ID가 부여된 30구 판이 표시된다 | High | Done |
| FR-02 | Split 실행 시 부모 랏이 Consumed(분할됨)이 되고 15개짜리 자식 랏 2개가 생성되며 계보 그래프에 간선이 그려진다 | High | Done |
| FR-03 | 한쪽 자식 랏을 출하하면 위치가 "마트"로 바뀐다 | High | Done |
| FR-04 | 상한 계란을 클릭하면 해당 계란은 🔴, 소속 랏은 🟡 Hold가 된다 | High | Done |
| FR-05 | 역추적 단계에서 소속 랏부터 농장까지의 경로가 순차 애니메이션으로 강조된다 | High | Done |
| FR-06 | 정추적 단계에서 루트 랏의 모든 자손 랏과 출하처가 🟡로 바뀌고 리콜 범위(수량, 출하처 수)가 표시된다 | High | Done |
| FR-07 | 판정(폐기/선별 출고/반품)을 고르면 상태가 바뀌고 이벤트 로그에 기록된다 | Medium | Done |
| FR-08 | 카드 A: 농장 2곳의 반판을 Merge한 뒤 상한 계란을 클릭하면 역추적 결과에 농장 2곳이 모두 나온다 | High | Done |
| FR-09 | 카드 B: 원자재 랏을 소비해 제품 랏을 만들고, 제품 랏에서 농장까지 역추적된다 | High | Done |
| FR-10 | 카드 C: 잔량 ID 정책 ①/②를 토글하면 계보 그래프와 조회 결과의 차이가 보인다 | Medium | Done |
| FR-11 | 모든 해설에 📘 ISO 공통 / 📐 ISA-95 / 🏢 회사 정책 배지가 붙고, 마우스를 올리면 근거가 툴팁으로 나온다 | Medium | Done |
| FR-12 | 이전 / 다음 / 처음부터 버튼으로 단계를 오갈 수 있다 | Medium | Done |
| FR-13 | 다크모드가 기본이고 토글로 라이트로 바꿀 수 있다 | Medium | Done |

### 3.2 Non-Functional Requirements

| Category | Criteria | Measurement Method |
|----------|----------|-------------------|
| 이해도 | 개념 해설 문장은 한 단계에 2문장 이하 | 문서 리뷰 |
| 정확성 | 표준 인용은 확인된 조항만 사용 | 0.3 표와 대조 |
| 반응형 | 1024px 이상 2×2 패널, 그 미만은 세로로 쌓임, 페이지 가로 스크롤 없음 (Design §5.1에서 확정) | Playwright 리사이즈 스크린샷 |
| 접근성 | 색만으로 상태를 구분하지 않음 (아이콘이나 텍스트 병기) | 스크린샷 확인 |
| 성능 | 단계 전환 애니메이션 체감 지연 없음 (노드 20개 이하) | 수동 확인 |

---

## 4. Success Criteria

### 4.1 Definition of Done

- [ ] FR-01 ~ FR-13 구현
- [ ] trace 함수 단위 테스트 통과 (Split 역추적, 형제 랏 포함 정추적, Merge 시 농장 2곳, 소비·변환 경로, 잔량 정책 ①/②)
- [ ] `pnpm typecheck` / `pnpm build` 에러 0건
- [ ] dev 서버에서 Playwright로 7스텝과 카드 A·B·C 스크린샷 검증 (다크·라이트)
- [ ] ROADMAP.md 갱신

### 4.2 Quality Criteria

- [ ] 도메인 레이어(`domain/`)는 React를 import하지 않음
- [ ] 파일 300줄 / 함수 50줄 이하
- [ ] 디버그 로그 없음, lint 에러 0건

---

## 5. Risks and Mitigation

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| 표준 조항을 잘못 인용해 개념이 왜곡됨 | High | Medium | 확인된 조항만 툴팁에 표기하고, 업종 경향은 "일반 경향"으로 명시 |
| Merge 때문에 그래프 레이아웃이 복잡해짐 | Medium | Medium | MVP는 시나리오별 고정 좌표로 레이아웃 (자동 레이아웃은 2차) |
| 애니메이션 욕심으로 범위가 커짐 | Medium | High | CSS transition만 사용, 애니메이션 라이브러리 추가 금지 |
| "빨간불 = 불량"으로 오해 | High | Medium | Hold(🟡)와 불량(🔴)을 색과 텍스트로 분리하고 해설에 명시 |

---

## 6. Impact Analysis

### 6.1 Changed Resources

| Resource | Type | Change Description |
|----------|------|--------------------|
| 프로젝트 전체 | 신규 | 빈 폴더에서 새로 생성. 기존 코드 없음 |

### 6.2 Current Consumers

해당 없음 (신규 프로젝트, 기존 소비자 없음).

### 6.3 Verification

- [x] 기존 코드 없음을 확인 (`lot-exam/`에는 `.bkit/`만 존재)

---

## 7. Architecture Considerations

### 7.1 Project Level Selection

| Level | Characteristics | Recommended For | Selected |
|-------|-----------------|-----------------|:--------:|
| **Starter** | Simple structure | Static sites, 학습용 데모 | ☑ |
| **Dynamic** | BaaS integration | Web apps with backend | ☐ |
| **Enterprise** | Strict layer separation | Complex architectures | ☐ |

> 백엔드가 없는 정적 학습 앱이라 Starter를 선택. 단, 도메인 로직은 `domain/`으로 분리한다 (전역 아키텍처 원칙).

### 7.2 Key Architectural Decisions

| Decision | Options | Selected | Rationale |
|----------|---------|----------|-----------|
| Framework | Next.js / Vite+React | **Vite + React + TS** | 한 페이지 정적 앱이라 SSR이 필요 없음 |
| State Management | useReducer / Zustand | **이벤트 로그 + 순수 replay (useState + useMemo)** | 이벤트 소싱이 곧 계보이고, 되돌리기가 공짜로 생김. 외부 라이브러리 불필요 (Design에서 reducer 대신 replay로 확정) |
| Graph | React Flow / 직접 SVG | **직접 SVG** | 노드 20개 이하라 라이브러리는 과잉 |
| Styling | Tailwind | **Tailwind (dark: 클래스)** | 전역 규칙 |
| Testing | Vitest / Playwright | **Vitest (도메인) + Playwright MCP (화면)** | trace 로직이 핵심 |
| Validation | Zod | **사용 안 함** | 외부 입력 없음 (시나리오는 내부 상수) |
| Package Manager | pnpm | **pnpm** | 전역 규칙 |

### 7.3 Folder Structure Preview

```
src/
├── domain/      # 타입(Lot, Farm, LotEvent), applyEvent, traceBackward/Forward, computeRecallScope
├── scenarios/   # 기본 7스텝, 카드 A·B·C의 이벤트 배열 + 해설 + 배지 데이터
├── state/       # useSimulator 훅 (스텝 이동, 사용자 이벤트, replay 결과 파생)
├── components/  # EggTray, GenealogyGraph, EventLog, ExplainPanel, ScenarioTabs, ThemeToggle
└── App.tsx
```

의존 방향: components → state → domain ← scenarios (domain은 아무것도 import하지 않음)

---

## 8. Convention Prerequisites

### 8.1 Existing Project Conventions

- [x] 전역 `CLAUDE.md` 코딩 규칙 (type 선호, as const, early return, 상수 추출)
- [ ] ESLint / Prettier / tsconfig → Vite 템플릿 기본값을 사용

### 8.2 Conventions to Define/Verify

| Category | Current State | To Define | Priority |
|----------|---------------|-----------|:--------:|
| **Naming** | missing | 랏 ID 형식 `LOT-001`, 자식 `LOT-001-A`, Merge `LOT-M01`, 제품 `PRD-001`, 잔량 `-R1` | High |
| **Folder structure** | missing | 7.3과 같음 | High |
| **상태 색상** | missing | Active=기본, Hold=🟡 amber, Rejected=🔴 red, Shipped=⚪ slate, Consumed=흐리게 | High |

### 8.3 Environment Variables Needed

없음 (외부 연동 없음).

---

## 9. Next Steps

1. [ ] `/pdca design egg-lot-simulator`: 타입 구조, 시나리오 이벤트 스크립트, 화면 레이아웃, 3가지 아키텍처 옵션
2. [ ] Design 승인 후 `/pdca do egg-lot-simulator`
3. [ ] `/pdca analyze`로 Gap 분석 → 90% 이상이면 보고서 작성

---

## Version History

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 0.1 | 2026-10-30 | Initial draft (MVP 1차 범위 확정: 기본 7스텝 + 카드 A·B·C) | 준 / Ally |
