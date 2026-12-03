// Design Ref: §5.6 — 시나리오는 스텝 배열(이벤트 + 해설 + 배지 + 포커스 + 인터랙션)로 정의하는 데이터다.
import type { Cause, Focus, LotEvent, NodeId, RemainderPolicy, Tracking } from '../domain/types'

export const SCENARIO_ID = {
  BASIC: 'BASIC',
  MERGE: 'MERGE',
  CONSUME: 'CONSUME',
  REMAINDER: 'REMAINDER',
  SERIAL: 'SERIAL',
  CONTAINER: 'CONTAINER',
} as const
export type ScenarioId = (typeof SCENARIO_ID)[keyof typeof SCENARIO_ID]

/** 카드별 사용자 토글 값 (C: 잔량 정책, D: 번호 방식·원인) */
export type ScenarioOptions = {
  remainderPolicy: RemainderPolicy
  tracking: Tracking
  cause: Cause
}

export const BADGE_KIND = {
  ISO: 'ISO',
  ISA95: 'ISA95',
  LAW: 'LAW',
  COMPANY: 'COMPANY',
} as const
export type BadgeKind = (typeof BADGE_KIND)[keyof typeof BADGE_KIND]

/** label: 배지에 보이는 짧은 이름, ref: 툴팁에 보이는 근거 문장 */
export type Badge = { kind: BadgeKind; label: string; ref: string }
export type Explain = { text: string; badges: Badge[] }

export const INTERACTION_TYPE = {
  CLICK_DEFECT: 'CLICK_DEFECT',
  CHOOSE_DISPOSITION: 'CHOOSE_DISPOSITION',
} as const

export type Interaction =
  | {
      type: typeof INTERACTION_TYPE.CLICK_DEFECT
      lotId: NodeId
      holdLotIds: NodeId[]
      /** v2: 클릭할 수 있는 칸을 제한 (없으면 전부). 원인 이야기와 맞는 알만 고르게 할 때 사용 */
      allowedSlots?: number[]
    }
  | { type: typeof INTERACTION_TYPE.CHOOSE_DISPOSITION; lotIds: NodeId[] }

export type Step = {
  id: string
  title: string
  events: LotEvent[]
  explain: Explain
  focus?: Focus
  interaction?: Interaction
  /** v2: 이 스텝부터 "판 번호 추적 vs 랏 번호 추적" 비교를 보여준다 (카드 G) */
  compare?: 'CONTAINER'
}

export type NodePosition = { x: number; y: number }

export type Scenario = {
  id: ScenarioId
  title: string
  /** v2: "💡 이 카드에서 배우는 것" 한 줄 */
  takeaway: string
  summary: string
  steps: Step[]
  layout: Record<NodeId, NodePosition>
}
