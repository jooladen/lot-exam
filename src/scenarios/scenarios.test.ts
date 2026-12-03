// Design Ref: §6.2 — 모든 시나리오 × 모든 스텝 × 옵션 조합이 오류 없이 재생되는지 검증한다.
// v2: 카드 D(4조합)·G 추가, 모든 시나리오에 핵심 한 줄 확인
import { describe, expect, it } from 'vitest'
import { replay } from '../domain/applyEvent'
import { computeRecallForCause } from '../domain/recallByCause'
import { traceByContainer } from '../domain/trace'
import { CAUSE, DISPOSITION, RECALL_PRECISION, REMAINDER_POLICY, TRACKING } from '../domain/types'
import { DEFAULT_OPTIONS, SCENARIO_TABS, getScenario } from './index'
import { buildInteractionEvents } from './interaction'
import type { InteractionInput } from './interaction'
import { collectEvents, findActiveCompare, findActiveFocus } from './playback'
import { WASHER_SERIALS } from './serial'
import type { UserEvents } from './playback'
import { INTERACTION_TYPE, SCENARIO_ID } from './types'
import type { Interaction, Scenario, ScenarioId, ScenarioOptions } from './types'

const withOptions = (overrides: Partial<ScenarioOptions>): ScenarioOptions => ({ ...DEFAULT_OPTIONS, ...overrides })

const CASES: { id: ScenarioId; options: ScenarioOptions; label: string }[] = [
  ...SCENARIO_TABS.map((tab) => ({ id: tab.id, options: DEFAULT_OPTIONS, label: 'default' })),
  { id: SCENARIO_ID.REMAINDER, options: withOptions({ remainderPolicy: REMAINDER_POLICY.NEW_ID }), label: 'NEW_ID' },
  { id: SCENARIO_ID.SERIAL, options: withOptions({ tracking: TRACKING.SERIAL }), label: 'SERIAL+FEED' },
  { id: SCENARIO_ID.SERIAL, options: withOptions({ cause: CAUSE.WASHER_FAULT }), label: 'LOT+WASHER' },
  {
    id: SCENARIO_ID.SERIAL,
    options: withOptions({ tracking: TRACKING.SERIAL, cause: CAUSE.WASHER_FAULT }),
    label: 'SERIAL+WASHER',
  },
]

const defaultInput = (interaction: Interaction): InteractionInput =>
  interaction.type === INTERACTION_TYPE.CLICK_DEFECT
    ? { type: INTERACTION_TYPE.CLICK_DEFECT, slot: interaction.allowedSlots?.[0] ?? 0 }
    : { type: INTERACTION_TYPE.CHOOSE_DISPOSITION, decision: DISPOSITION.SCRAP }

/** 사용자가 모든 인터랙션을 기본값으로 수행하며 끝까지 진행했을 때의 사용자 이벤트 */
function playThrough(scenario: Scenario): UserEvents {
  const userEvents: UserEvents = {}
  scenario.steps.forEach((step, index) => {
    if (step.interaction) userEvents[index] = buildInteractionEvents(step.interaction, defaultInput(step.interaction))
  })
  return userEvents
}

describe.each(CASES)('시나리오 $id ($label)', ({ id, options }) => {
  const scenario = getScenario(id, options)
  const userEvents = playThrough(scenario)

  it('모든 스텝이 오류 없이 재생되고, 포커스·인터랙션 대상 랏이 그 시점에 존재한다', () => {
    scenario.steps.forEach((step, index) => {
      const state = replay(collectEvents(scenario, index, userEvents))
      const active = findActiveFocus(scenario, index)
      if (active) expect(state.lots[active.focus.fromId], `${step.id} focus`).toBeDefined()
      if (step.interaction?.type === INTERACTION_TYPE.CLICK_DEFECT) {
        expect(state.lots[step.interaction.lotId], `${step.id} interaction`).toBeDefined()
      }
    })
  })

  it('최종 상태의 모든 노드에 그래프 좌표가 있다', () => {
    const state = replay(collectEvents(scenario, scenario.steps.length - 1, userEvents))
    const nodeIds = [...Object.keys(state.farms), ...Object.keys(state.destinations), ...Object.keys(state.lots)]
    for (const nodeId of nodeIds) expect(scenario.layout[nodeId], nodeId).toBeDefined()
  })

  it('핵심 한 줄과 해설이 있고 배지가 1개 이상이다', () => {
    expect(scenario.takeaway.length).toBeGreaterThan(0)
    for (const step of scenario.steps) {
      expect(step.explain.text.length).toBeGreaterThan(0)
      expect(step.explain.badges.length).toBeGreaterThan(0)
    }
  })
})

describe('findActiveFocus — 리콜 시점 고정', () => {
  it('판정 스텝에서도 활성 포커스는 리콜 스텝을 가리킨다 (리콜 범위가 판정 후 수량으로 바뀌지 않도록)', () => {
    const scenario = getScenario(SCENARIO_ID.BASIC, DEFAULT_OPTIONS)
    const recallIndex = scenario.steps.findIndex((s) => s.focus?.kind === 'RECALL')
    const lastIndex = scenario.steps.length - 1
    expect(findActiveFocus(scenario, lastIndex)?.focusStepIndex).toBe(recallIndex)
  })
})

describe('시나리오별 리콜 범위 (Plan의 학습 포인트)', () => {
  const recallAtRecallStep = (id: ScenarioId, options: ScenarioOptions = DEFAULT_OPTIONS) => {
    const scenario = getScenario(id, options)
    const index = scenario.steps.findIndex((s) => s.focus?.kind === 'RECALL')
    const state = replay(collectEvents(scenario, index, playThrough(scenario)))
    const focus = scenario.steps[index].focus!
    return computeRecallForCause(state, focus.fromId, focus.cause ?? { kind: 'LOT_ROOT' })
  }

  it('기본: 계란 30개, 출하처 1곳', () => {
    const scope = recallAtRecallStep(SCENARIO_ID.BASIC)
    expect(scope.totalByItem['계란'].qty).toBe(30)
    expect(scope.destinationIds).toHaveLength(1)
  })

  it('Merge: 계란 60개, 농장 2곳, 출하처 2곳', () => {
    const scope = recallAtRecallStep(SCENARIO_ID.MERGE)
    expect(scope.totalByItem['계란'].qty).toBe(60)
    expect(scope.farmIds).toHaveLength(2)
    expect(scope.destinationIds).toHaveLength(2)
  })

  it('소비·변환: 계란 15개 + 계란말이 5줄', () => {
    const scope = recallAtRecallStep(SCENARIO_ID.CONSUME)
    expect(scope.totalByItem['계란'].qty).toBe(15)
    expect(scope.totalByItem['계란말이'].qty).toBe(5)
  })

  it('잔량: 두 정책 모두 계란 23개 + 계란말이 2줄', () => {
    for (const remainderPolicy of [REMAINDER_POLICY.KEEP_ID, REMAINDER_POLICY.NEW_ID]) {
      const scope = recallAtRecallStep(SCENARIO_ID.REMAINDER, withOptions({ remainderPolicy }))
      expect(scope.totalByItem['계란'].qty).toBe(23)
      expect(scope.totalByItem['계란말이'].qty).toBe(2)
    }
  })

  it('카드 D: 4조합 중 "낱개 번호 + 세척기 고장"만 8개, 나머지는 30개', () => {
    const results = [
      { tracking: TRACKING.LOT, cause: CAUSE.FARM_FEED, qty: 30, precision: RECALL_PRECISION.LOT },
      { tracking: TRACKING.LOT, cause: CAUSE.WASHER_FAULT, qty: 30, precision: RECALL_PRECISION.LOT },
      { tracking: TRACKING.SERIAL, cause: CAUSE.FARM_FEED, qty: 30, precision: RECALL_PRECISION.LOT },
      { tracking: TRACKING.SERIAL, cause: CAUSE.WASHER_FAULT, qty: 8, precision: RECALL_PRECISION.UNIT },
    ]
    for (const expected of results) {
      const scope = recallAtRecallStep(SCENARIO_ID.SERIAL, withOptions(expected))
      expect(scope.totalByItem['계란'].qty, `${expected.tracking}+${expected.cause}`).toBe(expected.qty)
      expect(scope.precision).toBe(expected.precision)
    }
  })

  it('카드 D: 클릭할 수 있는 불량 알은 세척기 고장 범위(11~18번) 안에 있다 (이야기 일관성)', () => {
    const scenario = getScenario(SCENARIO_ID.SERIAL, withOptions({ tracking: TRACKING.SERIAL }))
    const index = scenario.steps.findIndex((s) => s.interaction?.type === INTERACTION_TYPE.CLICK_DEFECT)
    const interaction = scenario.steps[index].interaction
    if (interaction?.type !== INTERACTION_TYPE.CLICK_DEFECT) throw new Error('클릭 인터랙션 없음')
    const state = replay(collectEvents(scenario, index, {}))
    const serialsAtSlots = (interaction.allowedSlots ?? []).map((slot) => state.lots[interaction.lotId].units[slot])
    expect(serialsAtSlots.length).toBeGreaterThan(0)
    for (const serial of serialsAtSlots) expect(WASHER_SERIALS).toContain(serial)
  })

  it('카드 G: 판 번호로 추적하면 LOT-002까지 섞이고, 비교는 이후 스텝에도 유지된다', () => {
    const scenario = getScenario(SCENARIO_ID.CONTAINER, DEFAULT_OPTIONS)
    const lastIndex = scenario.steps.length - 1
    const state = replay(collectEvents(scenario, lastIndex, playThrough(scenario)))
    expect(findActiveCompare(scenario, lastIndex)).toBe('CONTAINER')
    expect(traceByContainer(state, 'LOT-001').lotIds.sort()).toEqual(['LOT-001', 'LOT-002'])
    expect(recallAtRecallStep(SCENARIO_ID.CONTAINER).totalByItem['계란'].qty).toBe(30)
  })
})
