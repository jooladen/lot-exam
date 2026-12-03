import { CAUSE, REMAINDER_POLICY, TRACKING } from '../domain/types'
import { basicScenario } from './basic'
import { consumeScenario } from './consume'
import { CONTAINER_SCENARIO_TITLE, containerScenario } from './container'
import { mergeScenario } from './merge'
import { REMAINDER_SCENARIO_TITLE, buildRemainderScenario } from './remainder'
import { SERIAL_SCENARIO_TITLE, buildSerialScenario } from './serial'
import { SCENARIO_ID } from './types'
import type { Scenario, ScenarioId, ScenarioOptions } from './types'

export const SCENARIO_TABS: { id: ScenarioId; title: string }[] = [
  { id: SCENARIO_ID.BASIC, title: basicScenario.title },
  { id: SCENARIO_ID.MERGE, title: mergeScenario.title },
  { id: SCENARIO_ID.CONSUME, title: consumeScenario.title },
  { id: SCENARIO_ID.REMAINDER, title: REMAINDER_SCENARIO_TITLE },
  { id: SCENARIO_ID.SERIAL, title: SERIAL_SCENARIO_TITLE },
  { id: SCENARIO_ID.CONTAINER, title: CONTAINER_SCENARIO_TITLE },
]

export const DEFAULT_OPTIONS: ScenarioOptions = {
  remainderPolicy: REMAINDER_POLICY.KEEP_ID,
  tracking: TRACKING.LOT,
  cause: CAUSE.FARM_FEED,
}

export function getScenario(id: ScenarioId, options: ScenarioOptions): Scenario {
  switch (id) {
    case SCENARIO_ID.BASIC:
      return basicScenario
    case SCENARIO_ID.MERGE:
      return mergeScenario
    case SCENARIO_ID.CONSUME:
      return consumeScenario
    case SCENARIO_ID.REMAINDER:
      return buildRemainderScenario(options.remainderPolicy)
    case SCENARIO_ID.SERIAL:
      return buildSerialScenario(options.tracking, options.cause)
    case SCENARIO_ID.CONTAINER:
      return containerScenario
  }
}
