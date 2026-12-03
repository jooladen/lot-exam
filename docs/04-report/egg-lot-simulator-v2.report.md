# egg-lot-simulator-v2 Completion Report

> **Status**: Complete (2차)
>
> **Project**: lot-exam
> **Version**: 0.2.0
> **Author**: Ally
> **Completion Date**: 2026-10-30
> **PDCA Cycle**: #2

---

## Executive Summary

### 1.1 Project Overview

| Item | Content |
|---|---|
| Feature | egg-lot-simulator-v2 (초보자 눈높이 2차: 번호를 붙이는 단위) |
| Start / End | 2026-10-30 / 2026-10-30 |
| Duration | 1 세션 (Plan → Design → Do → Check → Report, 질문 없이 연속 진행) |

### 1.2 Results Summary

```
┌─────────────────────────────────────────────┐
│  Match Rate: ≈96% (자체 분석)                 │
├─────────────────────────────────────────────┤
│  ✅ FR 완료:   10 / 10 (FR-14 ~ FR-23)        │
│  ✅ 테스트:    67 passed (1차 39 → +28)        │
│  ❌ 취소:      0                              │
└─────────────────────────────────────────────┘
```

### 1.3 Value Delivered

| Perspective | Content |
|---|---|
| **Problem** | 1차 사용 후 "뭐 하는 건지 모르겠다" — 용어와 카드 목적이 어려웠고 회사별 차이를 한눈에 볼 곳이 없었다. |
| **Solution** | 계란만으로 설명되는 카드 D(껍데기 번호 vs 낱개 번호)·G(계란판 ≠ 랏), 모든 카드의 💡 핵심 한 줄, 용어 사전 16개, 업종 비교표. |
| **Function/UX Effect** | 카드 D에서 토글 2개로 4조합을 바꾸면 **30 / 30 / 30 / 8**개 중 하나만 줄어드는 것을 본다. 카드 G에서 판 번호 추적 **60개(오답)** vs 랏 번호 추적 **30개(정답)**를 나란히 본다. |
| **Core Value** | "번호를 어디에 붙이느냐(낱개·묶음·그릇)가 추적의 정밀도와 비용을 결정한다"를 숫자로 체득한다. |

## 1.4 Success Criteria Final Status

| # | Criteria | Status | Evidence |
|---|---|:---:|---|
| SC-1 | FR-14~23 | ✅ | analysis §2 |
| SC-2 | 카드 D 4조합·카드 G 테스트 | ✅ | `src/domain/v2.test.ts`, `src/scenarios/scenarios.test.ts` |
| SC-3 | 테스트·typecheck·build·lint 0 에러 | ✅ | 67 passed, 나머지 0 |
| SC-4 | Playwright 다크·라이트·390px | ✅ | `.playwright-mcp/v2-*.png` |
| SC-5 | ROADMAP 갱신 | ✅ | `docs/ROADMAP.md` |
| SC-6 | domain React 무의존 | ✅ | grep 0건 |
| SC-7 | 파일 300줄 / 함수 50줄 | ⚠️ | `useSimulator` 약 75줄 |

**Success Rate**: 6/7 met + 1 partial

## 1.5 Decision Record Summary

| Source | Decision | Followed? | Outcome |
|---|---|:---:|---|
| [Plan] | 초보자 기준으로 D·G·핵심 한 줄·용어 사전·업종표 선택 | ✅ | 계란 비유를 벗어나지 않는 범위로 완성 |
| [Plan] | 난각번호를 시리얼이라 부르지 않음 | ✅ | "묶음 표시", "모든 알 동일"로 일관되게 표현 |
| [Design] | 1차 리콜 함수는 그대로, 원인별 리콜은 새 함수 | ✅ | 1차 수치 회귀 0 |
| [Design] | 낱개 번호 = 랏 + 번호 목록 | ✅ | 족보 그래프는 그대로, 정밀도만 비교 |
| [Design] | 용기 이동은 계보 간선 없음 | ✅ | 테스트로 고정 |
| [Design] | 학습 콘텐츠는 `src/content/` 데이터 | ✅ | 용어·업종 수정 시 컴포넌트 변경 불필요 |

## 2. Related Documents

| Phase | Document |
|---|---|
| Plan | [egg-lot-simulator-v2.plan.md](../01-plan/features/egg-lot-simulator-v2.plan.md) |
| Design | [egg-lot-simulator-v2.design.md](../02-design/features/egg-lot-simulator-v2.design.md) |
| Check | [egg-lot-simulator-v2.analysis.md](../03-analysis/egg-lot-simulator-v2.analysis.md) |
| Roadmap | [ROADMAP.md](../ROADMAP.md) |

## 3. Deliverables

| 구분 | 위치 |
|---|---|
| 도메인 분리·확장 | `src/domain/` guards, applyEvent, applyConsume, applyQuality, applyContainer, recallByCause, trace(+traceByContainer) |
| 시나리오 | `src/scenarios/serial.ts`, `container.ts`, 기존 4종에 takeaway, `index.ts`(options) |
| 학습 콘텐츠 | `src/content/glossary.ts`(16), `industries.ts`(4) |
| UI | OptionToggle, ContainerCompare, LearningPanels + ControlBar·LotCard·EggGrid·FloorView·RecallSummary 수정 |
| 삭제 | `PolicyToggle.tsx` (`OptionToggle`로 대체, 참조 0건 확인) |

## 4. Incomplete / Next

| Item | Priority |
|---|---|
| 카드 E 연속공정 (시간 기준 랏) | Medium |
| 카드 F 판정 정책 비교 | Medium |
| `useSimulator` 액션 분리 | Low |
| E2E 자동화, git 도입 | Medium |

## 5. Lessons Learned

- **Keep**: 도메인 테스트로 학습 수치(30/30/30/8, 60 vs 30)를 먼저 고정하니 UI 작업이 안전했다.
- **Problem**: "사용자가 아무 알이나 클릭할 수 있다"는 상호작용이 이야기(원인 = 11~18번)와 어긋나는 것을 화면 검증에서야 발견했다. 시나리오의 인터랙션도 데이터 일관성 테스트 대상이다 → 테스트 추가함.
- **Try**: 탭 이름과 버튼 글자가 겹치면 자동 검증 스크립트가 엉뚱한 것을 누른다. E2E는 `role`·`data-testid` 기준으로 작성한다.

## Version History

| Version | Date | Changes | Author |
|---|---|---|---|
| 1.0 | 2026-10-30 | Completion report created | Ally |
