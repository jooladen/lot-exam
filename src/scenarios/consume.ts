// Design Ref: §5.5 카드 B 소비·변환 (FR-09) — 원자재 랏이 공정을 거쳐 제품 랏이 되어도 계보는 이어진다.
import { REMAINDER_POLICY } from '../domain/types'
import { BADGES, DEST_HAPPY, DEST_STAR, FARM_SUNNY, HALF_TRAY, company, ev } from './common'
import { INTERACTION_TYPE, SCENARIO_ID } from './types'
import type { Scenario } from './types'

const PARENT = 'LOT-001'
const CHILD_A = 'LOT-001-A'
const CHILD_B = 'LOT-001-B'
const PRODUCT = 'PRD-001'
const PRODUCT_QTY = 5

export const consumeScenario: Scenario = {
  id: SCENARIO_ID.CONSUME,
  title: 'B. 소비·변환',
  takeaway: '모양이 바뀌어도 소비 기록만 있으면 농장까지 거슬러 간다',
  summary: '계란 15개로 계란말이를 만들어도, 계란말이 클레임 하나로 농장과 형제 계란판까지 찾아갑니다.',
  layout: {
    [FARM_SUNNY.id]: { x: 320, y: 40 },
    [PARENT]: { x: 320, y: 120 },
    [CHILD_A]: { x: 190, y: 210 },
    [CHILD_B]: { x: 450, y: 210 },
    [PRODUCT]: { x: 190, y: 300 },
    [DEST_STAR.id]: { x: 190, y: 390 },
    [DEST_HAPPY.id]: { x: 450, y: 300 },
  },
  steps: [
    {
      id: 'prepare',
      title: '입고·쪼개기·출하',
      events: [ev.receive(FARM_SUNNY, PARENT), ev.splitHalf(PARENT), ev.ship(CHILD_B, DEST_HAPPY)],
      explain: {
        text: '기본 시나리오와 같은 출발점입니다. LOT-001을 15개씩 나누고 LOT-001-B는 행복마트로 보냈습니다.',
        badges: [BADGES.identification, BADGES.sublot],
      },
    },
    {
      id: 'consume',
      title: '계란말이 생산',
      events: [ev.consume([{ lotId: CHILD_A, qty: HALF_TRAY }], PRODUCT, PRODUCT_QTY, REMAINDER_POLICY.KEEP_ID)],
      explain: {
        text: 'LOT-001-A 계란 15개를 모두 써서 계란말이 5줄(PRD-001)을 만들었습니다. 원자재 랏은 창고에서 사라지지만 족보에는 "소비됨"으로 남아 제품 랏과 이어집니다.',
        badges: [BADGES.consumption],
      },
    },
    {
      id: 'ship-product',
      title: '제품 출하',
      events: [ev.ship(PRODUCT, DEST_STAR)],
      explain: {
        text: '계란말이 PRD-001이 별빛편의점으로 출하됐습니다. 이제 계란과 계란말이가 서로 다른 곳에 있습니다.',
        badges: [BADGES.traceability],
      },
    },
    {
      id: 'claim',
      title: '고객 클레임',
      events: [],
      interaction: { type: INTERACTION_TYPE.CLICK_DEFECT, lotId: PRODUCT, holdLotIds: [PRODUCT] },
      explain: {
        text: '별빛편의점에서 계란말이가 이상하다는 클레임이 들어왔습니다. 계란말이 하나를 클릭해 PRD-001을 Hold하세요.',
        badges: [BADGES.status],
      },
    },
    {
      id: 'backward',
      title: '역추적: 공정을 거슬러',
      events: [],
      focus: { kind: 'BACKWARD', fromId: PRODUCT },
      explain: {
        text: '계란말이에서 출발해 소비 기록을 따라 LOT-001-A, LOT-001, 햇살농장까지 올라갑니다. 소비 기록이 없으면 여기서 길이 끊깁니다.',
        badges: [BADGES.oneStepBack, BADGES.consumption],
      },
    },
    {
      id: 'recall',
      title: '리콜 범위: 품목이 달라도',
      events: [ev.hold([CHILD_B])],
      focus: { kind: 'RECALL', fromId: PRODUCT },
      explain: {
        text: '같은 원자재 LOT-001에서 나온 LOT-001-B 계란 15개도 함께 위험합니다. 품목이 계란에서 계란말이로 바뀌어도 랏 연결은 끊기지 않습니다.',
        badges: [
          BADGES.oneStepForward,
          company(
            '원인 공정 판단',
            '원인이 농장이 아니라 계란말이 공정(예: 조리 온도)으로 밝혀지면 계란 LOT-001-B는 범위에서 뺄 수 있다. 원인 조사 후 범위를 좁히는 절차는 회사 정책이다.',
          ),
        ],
      },
    },
  ],
}
