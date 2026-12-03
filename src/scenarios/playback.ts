// 시나리오 재생 규칙 (React와 무관한 순수 함수). 훅과 무결성 테스트가 같은 규칙을 쓴다.
// Design Ref: §2.2 — 이벤트 수집: steps[0..stepIndex].events + 각 스텝의 사용자 이벤트
import type { Focus, LotEvent } from '../domain/types'
import type { Scenario } from './types'

/** key: 스텝 인덱스, value: 그 스텝에서 사용자 행동으로 생긴 이벤트 */
export type UserEvents = Record<number, LotEvent[]>

export function collectEvents(scenario: Scenario, stepIndex: number, userEvents: UserEvents): LotEvent[] {
  return scenario.steps
    .slice(0, stepIndex + 1)
    .flatMap((step, index) => [...step.events, ...(userEvents[index] ?? [])])
}

/**
 * 현재 스텝 이전까지 중 가장 최근의 포커스와 그 스텝 번호.
 * 포커스가 없는 스텝에서도 마지막 추적 결과를 계속 보여준다.
 * 리콜 범위는 "리콜을 결정한 시점"의 기록이므로 focusStepIndex 시점 상태로 계산해야 한다.
 */
export function findActiveFocus(
  scenario: Scenario,
  stepIndex: number,
): { focus: Focus; focusStepIndex: number } | undefined {
  for (let index = stepIndex; index >= 0; index -= 1) {
    const focus = scenario.steps[index]?.focus
    if (focus) return { focus, focusStepIndex: index }
  }
  return undefined
}

/** v2: 현재 스텝 이전까지 중 비교 패널(compare)을 켠 가장 최근 스텝. 이후 스텝에서도 비교를 유지한다 */
export function findActiveCompare(scenario: Scenario, stepIndex: number): 'CONTAINER' | undefined {
  for (let index = stepIndex; index >= 0; index -= 1) {
    const compare = scenario.steps[index]?.compare
    if (compare) return compare
  }
  return undefined
}

export function dropUserEventsAfter(userEvents: UserEvents, stepIndex: number): UserEvents {
  return Object.fromEntries(Object.entries(userEvents).filter(([index]) => Number(index) <= stepIndex))
}
