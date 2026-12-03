// Design Ref: §5.7 — 스텝 진행·사용자 이벤트·카드 옵션을 들고, 화면 상태는 매번 이벤트 재생으로 만든다.
// v2: policy → options(잔량 정책·번호 방식·원인), 원인별 리콜, 판 번호 비교
import { useMemo, useState } from 'react'
import { createEmptyState, replay } from '../domain/applyEvent'
import { describeEvent } from '../domain/describe'
import { computeRecallForCause } from '../domain/recallByCause'
import { computeHighlight, traceByContainer } from '../domain/trace'
import { DomainError, EVENT_TYPE } from '../domain/types'
import type { ContainerTraceResult, Disposition, Highlight, NodeId, RecallScope, SimState } from '../domain/types'
import { DEFAULT_OPTIONS, SCENARIO_TABS, getScenario } from '../scenarios'
import { buildInteractionEvents } from '../scenarios/interaction'
import { collectEvents, dropUserEventsAfter, findActiveCompare, findActiveFocus } from '../scenarios/playback'
import type { UserEvents } from '../scenarios/playback'
import { INTERACTION_TYPE, SCENARIO_ID } from '../scenarios/types'
import type { Scenario, ScenarioId, ScenarioOptions } from '../scenarios/types'

export type EventLogEntry = { text: string; isNew: boolean }

type Derived = {
  state: SimState
  eventLog: EventLogEntry[]
  highlight: Highlight
  recall: RecallScope | null
  containerTrace: ContainerTraceResult | null
  error: string | null
}

const EMPTY_DERIVED: Omit<Derived, 'error'> = {
  state: createEmptyState(),
  eventLog: [],
  highlight: {},
  recall: null,
  containerTrace: null,
}

function derive(scenario: Scenario, stepIndex: number, userEvents: UserEvents): Derived {
  try {
    const events = collectEvents(scenario, stepIndex, userEvents)
    const previousCount = collectEvents(scenario, stepIndex - 1, userEvents).length
    const state = replay(events)
    const active = findActiveFocus(scenario, stepIndex)
    // 리콜 범위는 리콜을 결정한 스텝 시점으로 고정한다 (이후 판정으로 수량이 바뀌어도 범위 기록은 유지)
    const recallState = active ? replay(collectEvents(scenario, active.focusStepIndex, userEvents)) : state
    const isRecall = active?.focus.kind === 'RECALL'
    return {
      state,
      eventLog: events.map((event, index) => ({ text: describeEvent(event), isNew: index >= previousCount })),
      highlight: active ? computeHighlight(state, active.focus) : {},
      recall: isRecall
        ? computeRecallForCause(recallState, active.focus.fromId, active.focus.cause ?? { kind: 'LOT_ROOT' })
        : null,
      containerTrace:
        isRecall && findActiveCompare(scenario, stepIndex) === 'CONTAINER'
          ? traceByContainer(recallState, active.focus.fromId)
          : null,
      error: null,
    }
  } catch (error) {
    if (error instanceof DomainError) return { ...EMPTY_DERIVED, error: error.message }
    throw error
  }
}

export function useSimulator() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>(SCENARIO_ID.BASIC)
  const [options, setOptions] = useState<ScenarioOptions>(DEFAULT_OPTIONS)
  const [stepIndex, setStepIndex] = useState(0)
  const [userEvents, setUserEvents] = useState<UserEvents>({})

  const scenario = useMemo(() => getScenario(scenarioId, options), [scenarioId, options])
  const derived = useMemo(() => derive(scenario, stepIndex, userEvents), [scenario, stepIndex, userEvents])
  const step = scenario.steps[stepIndex]
  const isInteractionPending = Boolean(step.interaction) && !userEvents[stepIndex]
  const isLast = stepIndex === scenario.steps.length - 1

  const goTo = (index: number) => {
    setStepIndex(index)
    setUserEvents((current) => dropUserEventsAfter(current, index))
  }

  const recordInteraction = (events: ReturnType<typeof buildInteractionEvents>) => {
    if (!isInteractionPending || events.length === 0) return
    setUserEvents((current) => ({ ...current, [stepIndex]: events }))
  }

  const pendingDefect =
    isInteractionPending && step.interaction?.type === INTERACTION_TYPE.CLICK_DEFECT ? step.interaction : null
  const pendingDefectLotId: NodeId | null = pendingDefect?.lotId ?? null
  const pendingDefectSlots: number[] | null = pendingDefect?.allowedSlots ?? null

  return {
    tabs: SCENARIO_TABS,
    scenario,
    step,
    stepIndex,
    stepCount: scenario.steps.length,
    options,
    ...derived,
    isInteractionPending,
    pendingDefectLotId,
    pendingDefectSlots,
    chosenDisposition: findChosenDisposition(userEvents[stepIndex]),
    canPrev: stepIndex > 0,
    canNext: !isLast && !isInteractionPending,
    next: () => {
      if (isLast || isInteractionPending) return
      setStepIndex(stepIndex + 1)
    },
    prev: () => {
      if (stepIndex === 0) return
      goTo(stepIndex - 1)
    },
    reset: () => goTo(0),
    selectScenario: (id: ScenarioId) => {
      setScenarioId(id)
      setStepIndex(0)
      setUserEvents({})
    },
    setOption: <K extends keyof ScenarioOptions>(key: K, value: ScenarioOptions[K]) =>
      setOptions((current) => ({ ...current, [key]: value })),
    clickEgg: (lotId: NodeId, slot: number) => {
      if (!step.interaction || lotId !== pendingDefectLotId) return
      if (pendingDefectSlots && !pendingDefectSlots.includes(slot)) return
      recordInteraction(buildInteractionEvents(step.interaction, { type: INTERACTION_TYPE.CLICK_DEFECT, slot }))
    },
    chooseDisposition: (decision: Disposition) => {
      if (!step.interaction) return
      recordInteraction(buildInteractionEvents(step.interaction, { type: INTERACTION_TYPE.CHOOSE_DISPOSITION, decision }))
    },
  }
}

function findChosenDisposition(events: UserEvents[number] | undefined): Disposition | null {
  const found = events?.find((event) => event.type === EVENT_TYPE.DISPOSITION)
  return found?.type === EVENT_TYPE.DISPOSITION ? found.decision : null
}

export type Simulator = ReturnType<typeof useSimulator>
