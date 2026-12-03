# egg-lot-simulator Completion Report

> **Status**: Complete (MVP 1차)
>
> **Project**: lot-exam
> **Version**: 0.1.0
> **Author**: 준 (with Ally)
> **Completion Date**: 2026-10-30
> **PDCA Cycle**: #1

---

## Executive Summary

### 1.1 Project Overview

| Item | Content |
|------|---------|
| Feature | egg-lot-simulator (계란 판 쪼개기로 배우는 MES 랏 추적) |
| Start Date | 2026-10-30 |
| End Date | 2026-10-30 |
| Duration | 1 세션 (Plan → Design → Do → Check → Act-1 → Report) |

### 1.2 Results Summary

```
┌─────────────────────────────────────────────┐
│  Design Match Rate: 95.6% (Act-1 이전)        │
├─────────────────────────────────────────────┤
│  ✅ FR 완료:        13 / 13                   │
│  ✅ Success Criteria: 7 / 8 (+1 부분)          │
│  ✅ 테스트:          39 passed                 │
│  ❌ 취소:            0                         │
└─────────────────────────────────────────────┘
```

### 1.3 Value Delivered

| Perspective | Content |
|-------------|---------|
| **Problem** | MES 랏 개념은 회사마다 규칙이 달라서, 표준이 요구하는 것과 회사가 정한 것을 구분하기 어렵고 추적 범위가 머리에 그려지지 않았다. |
| **Solution** | 이벤트 재생(event sourcing)과 DAG 계보 그래프로 만든 계란판 시뮬레이터. 모든 해설에 📘 ISO / 📐 ISA-95 / 🏢 회사 정책 배지와 근거 툴팁을 붙였다. |
| **Function/UX Effect** | 4개 시나리오에서 리콜 범위를 클릭으로 체험한다: 기본 **계란 30개·1곳**, Merge **60개·농장 2·매장 2**, 소비 **계란 15 + 계란말이 5줄**, 잔량 정책 **양쪽 모두 23 + 2줄**. 다크/라이트, 390px 모바일을 지원한다. |
| **Core Value** | "Split은 형제를, Merge는 농장을 늘린다", "잔량 정책은 범위가 아니라 이름표를 바꾼다"를 숫자로 체득한다. 이 숫자는 테스트로 고정되어 있다. |

---

## 1.4 Success Criteria Final Status

| # | Criteria | Status | Evidence |
|---|---------|:------:|----------|
| SC-1 | FR-01~13 구현 | ✅ Met | analysis §3 |
| SC-2 | trace 단위 테스트 (Split 역추적, 형제 정추적, Merge 농장 2, 소비 경로, 잔량 ①/②) | ✅ Met | `src/domain/domain.test.ts`, `src/scenarios/scenarios.test.ts` — 39 passed |
| SC-3 | typecheck / build 에러 0 | ✅ Met | `pnpm typecheck`, `pnpm build` 최종 실행 OK |
| SC-4 | Playwright 스크린샷 (다크·라이트) | ✅ Met | `.playwright-mcp/*.png` 11장 |
| SC-5 | ROADMAP 갱신 | ✅ Met | `docs/ROADMAP.md` |
| SC-6 | domain이 React를 import하지 않음 | ✅ Met | grep 0건 |
| SC-7 | 디버그 로그 0, lint 0 | ✅ Met | console 0건, oxlint 0 |
| SC-8 | 파일 300줄 / 함수 50줄 이하 | ⚠️ Partial | `useSimulator` 약 65줄 (의도적 유지, §4.1) |

**Success Rate**: 7/8 met + 1 partial (88% 완전 충족, 부분 포함 100% 대응)

## 1.5 Decision Record Summary

| Source | Decision | Followed? | Outcome |
|--------|----------|:---------:|---------|
| [Plan] | MVP = 기본 7스텝 + 카드 A·B·C | ✅ | 4개 시나리오 모두 동작. D~G는 2차 |
| [Plan] | ISO 조항은 배지 + 툴팁 | ✅ | 화면이 단순하고 근거는 hover·focus로 확인 |
| [Plan] | 표준 인용은 확인된 조항만 | ✅ | ISO 9001 8.5.2·8.7, ISO 9000 3.6.13, ISO 22005, EU 178/2002 Art.18, ISA-95. ISO 22000 조항 번호는 미표기 |
| [Design] | Option C (domain/scenarios/state/components) | ✅ | 도메인 React 의존 0, 2차 카드는 시나리오 파일만 추가 |
| [Design] | 이벤트 재생으로 상태 생성 | ✅ | 되돌리기와 로그를 별도 구현 없이 얻음. 리콜 시점 고정도 "그 시점까지 재생"으로 간단히 해결 |
| [Design] | 랏 상태 2축 (stage/quality) | ✅ | "출하됐지만 Hold" 표현, 테스트로 고정 |
| [Design] | 판정 MRB 용어 (SCRAP/REWORK/RETURN_TO_VENDOR) | ✅ | 화면은 한국어, 코드는 실무 용어 |
| [Design] | 그래프 고정 좌표 | ✅ | 4종에는 충분. 카드가 늘면 자동 배치 필요 |

---

## 2. Related Documents

| Phase | Document | Status |
|-------|----------|--------|
| Plan | [egg-lot-simulator.plan.md](../01-plan/features/egg-lot-simulator.plan.md) | ✅ Finalized (FR Done 반영) |
| Design | [egg-lot-simulator.design.md](../02-design/features/egg-lot-simulator.design.md) | ✅ v0.2 (구현 동기화) |
| Check | [egg-lot-simulator.analysis.md](../03-analysis/egg-lot-simulator.analysis.md) | ✅ Complete |
| Roadmap | [ROADMAP.md](../ROADMAP.md) | ✅ |
| Act | Current document | ✅ |

---

## 3. Completed Items

### 3.1 Functional Requirements

| ID | Requirement | Status |
|----|-------------|--------|
| FR-01~07 | 기본 시나리오 7스텝 (입고 → Split → 출하 → 불량·Hold → 역추적 → 정추적·리콜 → 판정) | ✅ |
| FR-08 | 카드 A Merge (농장 2곳 역추적, 리콜 2배) | ✅ |
| FR-09 | 카드 B 소비·변환 (계란말이 → 농장 역추적) | ✅ |
| FR-10 | 카드 C 잔량 ID 정책 토글 | ✅ |
| FR-11 | 📘/📐/🏢 배지 + 근거 툴팁 | ✅ |
| FR-12 | 이전/다음/처음부터 | ✅ |
| FR-13 | 다크 기본 + 토글 | ✅ |

### 3.2 Non-Functional Requirements

| Item | Target | Achieved | Status |
|------|--------|----------|--------|
| 이해도 | 스텝 해설 2문장 이하 | 전 스텝 충족 | ✅ |
| 정확성 | 확인된 조항만 인용 | Plan §1.3 목록과 일치 | ✅ |
| 반응형 | ≥1024px 2×2, 그 미만 세로, 페이지 가로 스크롤 없음 | 390px scrollWidth 375 | ✅ |
| 접근성 | 색만으로 구분하지 않음 | 카드 배지 아이콘+텍스트, 그래프 역할 기호 | ✅ |
| 성능 | 체감 지연 없음 | 노드 11개 이하, 빌드 JS gzip 83KB | ✅ |

### 3.3 Deliverables

| Deliverable | Location | Status |
|-------------|----------|--------|
| 도메인 (타입, 이벤트 적용, 추적, 문장) | `src/domain/` | ✅ |
| 시나리오 4종 + 재생 규칙 | `src/scenarios/` | ✅ |
| 훅·테마 | `src/state/` | ✅ |
| UI 컴포넌트 15개 | `src/components/` | ✅ |
| 테스트 39개 | `src/**/*.test.ts` | ✅ |
| 문서 | `docs/` (Plan, Design v0.2, Analysis, Report, ROADMAP) | ✅ |

---

## 4. Incomplete Items

### 4.1 Carried Over to Next Cycle

| Item | Reason | Priority | Estimated Effort |
|------|--------|----------|------------------|
| 카드 D~G (시리얼 vs 랏, 연속공정, 판정 정책, 용기≠랏) | MVP 범위 밖 | High | 시나리오당 0.5일 |
| 업종 비교 패널 | MVP 범위 밖 | Medium | 0.5일 |
| E2E 자동화 (`tests/e2e/*.spec.ts`) | 이번에는 Playwright MCP로 수동 검증 | Medium | 0.5일 |
| `useSimulator` 액션 분리 | 지금은 분리 이득보다 추적 비용이 큼 | Low | 1시간 |
| 그래프 자동 배치 | 카드 5개 이상부터 필요 | Low | 1일 |

### 4.2 Cancelled/On Hold Items

| Item | Reason | Alternative |
|------|--------|-------------|
| - | - | - |

---

## 5. Quality Metrics

### 5.1 Final Analysis Results

| Metric | Target | Final |
|--------|--------|-------|
| Design Match Rate | 90% | 95.6% (Act-1 이전 측정, Act-1에서 Gap 10건 중 9건 해결) |
| Tests | 도메인 + 시나리오 | 39 passed |
| Lint | 0 | 0 |
| Security Issues | 0 Critical | 0 (외부 입력·네트워크·시크릿 없음, innerHTML 미사용) |

### 5.2 Resolved Issues

| Issue | Resolution | Result |
|-------|------------|--------|
| 판정 후 리콜 범위가 30 → 29로 바뀜 | 리콜 스텝 시점 상태로 계산 + 회귀 테스트 | ✅ |
| 도구 호출마다 dev 서버가 브라우저를 새로고침 | `.bkit/**`, `.playwright-mcp/**` 감시 제외 (실험으로 원인 확인) | ✅ |
| 계란말이 이모지가 돋보기처럼 보임 | CSS "말이" 칩 | ✅ |
| 모바일 그래프 글자 과소 | 최소 폭 + 패널 내부 스크롤 | ✅ |
| 그래프 역할이 색으로만 구분됨 | 노드에 역할 기호 | ✅ |
| 소비 로그의 잔량 문구 오해 | "잔량이 남으면 …"으로 수정 | ✅ |

---

## 6. Lessons Learned & Retrospective

### 6.1 What Went Well (Keep)

- 도메인을 순수 함수로 분리해서, 핵심 학습 수치(30/60/15+5/23+2)를 UI 없이 테스트로 먼저 고정했다.
- 이벤트 재생 구조 덕분에 "리콜 시점 고정" 버그를 "그 스텝까지만 재생"이라는 한 줄짜리 아이디어로 고쳤다.
- 작성자가 아닌 독립 에이전트에게 Gap 분석을 맡겨 문서 낡음 13곳을 찾았다.

### 6.2 What Needs Improvement (Problem)

- 비교표에서 파일 수를 약 14개로 추정했지만 실제는 35개였다. 추정 근거가 약했다.
- 문서 동기화를 구현 직후가 아니라 Check 이후에 몰아서 했다.
- 화면 검증 초반에 원인 모를 새로고침으로 시간을 썼다. 원인은 개발 도구(bkit 훅)였다.

### 6.3 What to Try Next (Try)

- 2차 카드부터는 시나리오 파일과 Design §5.5 표를 같은 커밋에서 갱신한다.
- Playwright 수동 검증 스크립트를 `tests/e2e`로 옮겨 재실행 가능하게 만든다.
- git을 도입해 롤백 지점을 확보한다.

---

## 7. Process Improvement Suggestions

| Phase | Current | Improvement Suggestion |
|-------|---------|------------------------|
| Design | 파일 수를 감으로 추정 | 모듈 맵에서 파일 목록을 먼저 뽑고 센다 |
| Do | 문서 동기화를 뒤로 미룸 | 모듈 완료마다 Design 차이를 기록 |
| Check | 정적 분석 + 수동 런타임 | E2E 스펙 파일로 런타임 점수 자동화 |

---

## 8. Next Steps

### 8.1 Immediate

- [ ] `pnpm dev`로 직접 체험 (기본 → A → B → C 순서 권장)
- [ ] git 저장소 초기화 후 MVP 커밋 (롤백 지점)

### 8.2 Next PDCA Cycle

| Item | Priority |
|------|----------|
| 카드 D 시리얼 vs 랏 (난각번호 한 알 추적) | High |
| 카드 G 용기 ≠ 랏 | High |
| 카드 E 연속공정 (시간 기준 랏) | Medium |
| 업종 비교 패널 | Medium |

---

## 9. Changelog

### v0.1.0 (2026-10-30)

**Added:**
- 시나리오 4종 (기본 7스텝, Merge, 소비·변환, 잔량 ID 정책)
- 현장 뷰 / 족보 DAG 그래프 / 해설·배지 / 이벤트 로그·리콜 범위
- 다크 기본 테마 + 토글, 모바일 레이아웃
- 도메인·시나리오 테스트 39개

**Fixed:**
- 판정 후 리콜 범위 변동, 모바일 그래프 가독성, 제품 아이콘 렌더링, dev 서버 불필요한 새로고침

---

## Version History

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 1.0 | 2026-10-30 | Completion report created | Ally |
