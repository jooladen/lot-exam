// Design Ref: §5.5 카드 C 잔량 ID 정책 (FR-10) — 정책에 따라 시나리오를 다시 만든다.
// 핵심: 리콜 범위는 같고, 기록되는 이름표(ID)만 달라진다.
import { REMAINDER_POLICY } from '../domain/types'
import type { RemainderPolicy } from '../domain/types'
import { BADGES, DEST_HAPPY, FARM_SUNNY, company, ev } from './common'
import { INTERACTION_TYPE, SCENARIO_ID } from './types'
import type { Scenario } from './types'

const PARENT = 'LOT-001'
const CHILD_A = 'LOT-001-A'
const CHILD_B = 'LOT-001-B'
const REMAINDER = 'LOT-001-A-R1'
const PRODUCT = 'PRD-001'
const USED_QTY = 7
const PRODUCT_QTY = 2

const REMAINDER_POLICY_BADGE = company(
  '잔량 ID 정책',
  '일부만 쓰고 남은 수량에 같은 ID를 유지할지 새 ID를 줄지는 표준이 정하지 않는다. 어느 쪽이든 계보로 원래 랏과 이어져 있으면 추적성 요구는 충족된다.',
)

const CONSUME_TEXT: Record<RemainderPolicy, string> = {
  [REMAINDER_POLICY.KEEP_ID]:
    'LOT-001-A에서 7개만 써서 계란말이 2줄을 만들었습니다. [같은 ID 유지] 정책이라 남은 8개도 계속 LOT-001-A이고 수량만 15에서 8로 바뀝니다.',
  [REMAINDER_POLICY.NEW_ID]:
    'LOT-001-A에서 7개만 써서 계란말이 2줄을 만들었습니다. [새 ID 부여] 정책이라 LOT-001-A는 닫히고 남은 8개에 LOT-001-A-R1이라는 새 이름표가 붙습니다.',
}

export const remainderLotIdOf = (policy: RemainderPolicy) =>
  policy === REMAINDER_POLICY.KEEP_ID ? CHILD_A : REMAINDER

export const REMAINDER_SCENARIO_TITLE = 'C. 잔량 ID 정책'

// 두 정책이 같은 좌표를 쓴다. KEEP_ID에서는 REMAINDER 노드가 생기지 않아 그려지지 않는다.
const REMAINDER_LAYOUT: Scenario['layout'] = {
  [FARM_SUNNY.id]: { x: 320, y: 40 },
  [PARENT]: { x: 320, y: 120 },
  [CHILD_A]: { x: 190, y: 210 },
  [CHILD_B]: { x: 450, y: 210 },
  [DEST_HAPPY.id]: { x: 450, y: 300 },
  [PRODUCT]: { x: 110, y: 300 },
  [REMAINDER]: { x: 270, y: 300 },
}

export function buildRemainderScenario(policy: RemainderPolicy): Scenario {
  return {
    id: SCENARIO_ID.REMAINDER,
    title: REMAINDER_SCENARIO_TITLE,
    takeaway: '잔량 ID 정책은 리콜 범위가 아니라 이름표를 바꾼다',
    summary: '판의 일부만 쓰고 남은 계란에 같은 이름표를 쓸까, 새 이름표를 붙일까? 위의 정책 토글로 비교해 보세요.',
    layout: REMAINDER_LAYOUT,
    steps: [
      {
        id: 'prepare',
        title: '입고·쪼개기·출하',
        events: [ev.receive(FARM_SUNNY, PARENT), ev.splitHalf(PARENT), ev.ship(CHILD_B, DEST_HAPPY)],
        explain: {
          text: 'LOT-001을 15개씩 나누고 LOT-001-B는 행복마트로 보냈습니다. 이번에는 창고의 LOT-001-A를 일부만 씁니다.',
          badges: [BADGES.identification, BADGES.sublot],
        },
      },
      {
        id: 'partial-consume',
        title: '7개만 사용',
        events: [ev.consume([{ lotId: CHILD_A, qty: USED_QTY }], PRODUCT, PRODUCT_QTY, policy)],
        explain: { text: CONSUME_TEXT[policy], badges: [REMAINDER_POLICY_BADGE, BADGES.consumption] },
      },
      {
        id: 'compare',
        title: '두 정책 비교',
        events: [],
        explain: {
          text: '위의 정책 토글을 바꿔 족보 뷰를 비교해 보세요. 같은 ID 유지는 그래프가 단순하지만 "LOT-001-A가 몇 개였지?"에 답하려면 시점을 따져야 하고, 새 ID 부여는 노드가 늘지만 ID마다 수량이 변하지 않습니다.',
          badges: [REMAINDER_POLICY_BADGE],
        },
      },
      {
        id: 'defect',
        title: '제품 불량',
        events: [],
        interaction: { type: INTERACTION_TYPE.CLICK_DEFECT, lotId: PRODUCT, holdLotIds: [PRODUCT] },
        explain: {
          text: '계란말이 PRD-001에서 불량이 나왔습니다. 계란말이 하나를 클릭해 Hold하세요.',
          badges: [BADGES.status],
        },
      },
      {
        id: 'recall',
        title: '리콜 범위: 정책과 무관',
        events: [ev.hold([remainderLotIdOf(policy), CHILD_B])],
        focus: { kind: 'RECALL', fromId: PRODUCT },
        explain: {
          text: '어느 정책이든 리콜 범위는 계란 23개(남은 8개 + 형제 15개)와 계란말이 2줄로 같습니다. 달라지는 것은 범위가 아니라 기록에 남는 이름표입니다.',
          badges: [BADGES.oneStepForward, REMAINDER_POLICY_BADGE],
        },
      },
    ],
  }
}
