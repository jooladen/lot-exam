# 🥚 egg-lot-simulator Roadmap

> 마지막 갱신: 2026-10-30 · 현재 위치: **2차 완료 (Report 작성됨) → 3차 대기**
>
> 범례: ✅ 완료 · 🔄 진행 중 · ⏳ 대기 · ⏸️ 2차로 미룸

## 진행 바

```
[Plan] ✅ → [Design] ✅ → [Do] ✅ → [Check] ✅ 95.6% → [Act-1] ✅ → [Report] ✅
Do 내부:  module-1 ✅  module-2 ✅  module-3 ✅  module-4 ✅  module-5 ✅
진행률: ██████████ 6/6 단계 (MVP 1차)
```

## MVP 1차 마일스톤

| # | 마일스톤 | 산출물 | 상태 |
|---|---|---|:---:|
| M0 | Plan 문서 (범위 확정 + 개념 지도) | `docs/01-plan/features/egg-lot-simulator.plan.md` | ✅ |
| M1 | Design 문서 (v0.2, 구현 동기화) | `docs/02-design/features/egg-lot-simulator.design.md` | ✅ |
| M2 | `module-1` 셋업 (Vite 8 + React 19 + TS 7 + Tailwind 4 + Vitest 5, 다크모드) | `package.json`, `src/state/theme.ts` | ✅ |
| M3 | `module-2` 도메인 + 단위 테스트 | `src/domain/` | ✅ |
| M4 | `module-3` 시나리오 4종 + 무결성 테스트 | `src/scenarios/` | ✅ |
| M5 | `module-4` 훅 + 현장 뷰·족보 뷰·이벤트 로그 | `src/state/useSimulator.ts`, `src/components/` | ✅ |
| M6 | 카드 A: Merge (FR-08) | 계란 60 · 농장 2 · 매장 2 | ✅ |
| M7 | 카드 B·C: 소비·변환, 잔량 정책 토글 (FR-09, FR-10) | 15+5줄 / 23+2줄 (양 정책) | ✅ |
| M8 | 배지·툴팁, 단계 이동, 반응형 (FR-11~13) | `Badge`, `ControlBar`, 390px 검증 | ✅ |
| M9 | `module-5` 검증: typecheck·build 0에러, 테스트 39 통과, 스크린샷 11장 | `.playwright-mcp/` | ✅ |
| M10 | Gap 분석 95.6% + Act-1 + 완료 보고서 | `docs/03-analysis/`, `docs/04-report/` | ✅ |

## 2차: egg-lot-simulator-v2 (초보자 눈높이)

```
[Plan] ✅ → [Design] ✅ → [Do] ✅ → [Check] ✅ ≈96% → [Report] ✅
진행률: ██████████ 5/5 단계 (2차 완료)
```

| # | 항목 | 상태 |
|---|---|:---:|
| V2-0 | Plan 문서 | ✅ |
| V2-1 | Design 문서 | ✅ |
| V2-2 | 카드 D: 낱개 번호 vs 껍데기 번호 (4조합 30/30/30/8) | ✅ |
| V2-3 | 카드 G: 계란판 ≠ 랏 (판 번호 추적 60 오답 vs 랏 번호 30 정답) | ✅ |
| V2-4 | 전 카드 "💡 이 카드에서 배우는 것" 한 줄 | ✅ |
| V2-5 | 용어 사전 (16개) | ✅ |
| V2-6 | 업종 비교표 (반도체/식품/제약/자동차) | ✅ |
| V2-7 | 검증(테스트 67) + Gap 분석 + 보고서 | ✅ |

## 3차 후보

| # | 항목 | 상태 |
|---|---|:---:|
| P3-1 | 카드 E: 연속공정 (액란 탱크, 시간 기준 랏) | ⏸️ |
| P3-2 | 카드 F: 판정 정책 비교 | ⏸️ |
| P3-3 | 자유 모드 (Split 수량 직접 입력) | ⏸️ |
| P3-4 | E2E 자동화 (`tests/e2e/*.spec.ts`) | ⏸️ |
| P3-5 | git 도입 + 커밋 | ⏸️ |

## 결정 로그

| 날짜 | 결정 | 이유 |
|---|---|---|
| 2026-10-30 | MVP = 기본 7스텝 + 카드 A·B·C | 회사별 차이를 가장 잘 보여주는 세 장 |
| 2026-10-30 | ISO 조항은 배지 + 툴팁으로 표시 | 화면 단순성과 정확성의 균형 |
| 2026-10-30 | 로드맵은 별도 ROADMAP.md | Plan 문서 비대화 방지, 진행 추적 전용 |
| 2026-10-30 | 아키텍처 Option C (Pragmatic) | trace 로직을 React와 분리해 테스트, 2차 카드는 데이터만 추가 |
| 2026-10-30 | 랏 상태를 진행 축(stage)과 품질 축(quality)으로 분리 | "출하됐지만 Hold" 같은 실제 상황을 표현하기 위해 |
| 2026-10-30 | 리콜 깊이는 보수적 정책(RAW 루트까지)만 구현 | MVP 단순화. 깊이 자체가 회사 정책임을 해설에 명시 |
| 2026-10-30 | 판정 상수를 MRB 용어로 (SCRAP / REWORK / RETURN_TO_VENDOR) | 고객 현장 용어와 일치 |
| 2026-10-30 | 패키지 버전은 create-vite 최신 템플릿 조합을 따름 | 호환성이 검증된 조합 사용 |
| 2026-10-30 | 리콜 범위는 리콜 스텝 시점으로 고정 | 판정(REWORK) 후 범위 숫자가 바뀌던 버그 수정 |
| 2026-10-30 | ISA-95 배지는 📐 (ISO 📘와 구분) | ISA-95는 ISO가 아닌 IEC/ISA 계열 |
| 2026-10-30 | Vite 감시에서 `.bkit/**`, `.playwright-mcp/**` 제외 | 도구 기록 파일 때문에 브라우저가 새로고침되던 문제 |
