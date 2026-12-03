// v2 Design Ref: §5.4 카드 G — 계란판(용기) ≠ 랏. 판은 재사용되므로 판 번호로 추적하면 무관한 랏이 섞인다.
import { BADGES, DEST_HANBIT, FARM_GREEN, FARM_SUNNY, TRAY_SIZE, ev } from './common'
import { INTERACTION_TYPE, SCENARIO_ID } from './types'
import type { Scenario } from './types'

const TODAY_LOT = 'LOT-001'
const NEXT_DAY_LOT = 'LOT-002'
const OLD_TRAY = 'T-01'
const NEW_TRAY = 'T-07'

export const CONTAINER_SCENARIO_TITLE = 'G. 계란판 ≠ 랏'

export const containerScenario: Scenario = {
  id: SCENARIO_ID.CONTAINER,
  title: CONTAINER_SCENARIO_TITLE,
  takeaway: '판은 그릇일 뿐 — 추적은 판 번호가 아니라 랏 번호로',
  summary: '계란을 다른 판에 옮겨 담고, 빈 판을 다음 날 재사용합니다. 판 번호로 추적하면 무엇이 틀어지는지 봅니다.',
  layout: {
    [FARM_SUNNY.id]: { x: 170, y: 40 },
    [FARM_GREEN.id]: { x: 470, y: 40 },
    [TODAY_LOT]: { x: 170, y: 140 },
    [NEXT_DAY_LOT]: { x: 470, y: 140 },
    [DEST_HANBIT.id]: { x: 470, y: 240 },
  },
  steps: [
    {
      id: 'receive',
      title: '입고: 판에 담기',
      events: [ev.receive(FARM_SUNNY, TODAY_LOT, TRAY_SIZE, { shellCode: '1030A12342' }), ev.load(TODAY_LOT, OLD_TRAY)],
      explain: {
        text: '햇살농장 계란 30개(LOT-001)를 플라스틱 판 🧺 T-01에 담았습니다. 랏 번호는 계란 묶음의 이름이고, 판 번호는 그릇의 이름입니다.',
        badges: [BADGES.identification, BADGES.containerModel],
      },
    },
    {
      id: 'repack',
      title: '옮겨 담기',
      events: [ev.load(TODAY_LOT, NEW_TRAY)],
      explain: {
        text: 'T-01 판에 금이 가서 계란을 새 판 🧺 T-07로 옮겼습니다. 판 번호는 바뀌었지만 랏 번호 LOT-001은 그대로이고, 족보에도 새 선이 생기지 않습니다.',
        badges: [BADGES.containerModel],
      },
    },
    {
      id: 'reuse',
      title: '빈 판 재사용',
      events: [ev.receive(FARM_GREEN, NEXT_DAY_LOT, TRAY_SIZE, { shellCode: '1031B56781' }), ev.load(NEXT_DAY_LOT, OLD_TRAY)],
      explain: {
        text: '다음 날, 수리한 T-01 판에 푸른농장 계란(LOT-002)을 담았습니다. 같은 판이 이틀 동안 서로 다른 랏을 담은 것입니다.',
        badges: [BADGES.containerPolicy],
      },
    },
    {
      id: 'ship',
      title: '출하',
      events: [ev.ship(NEXT_DAY_LOT, DEST_HANBIT)],
      explain: {
        text: 'LOT-002는 판째로 한빛마트에 출하됐습니다. LOT-001은 창고에 있습니다.',
        badges: [BADGES.traceability],
      },
    },
    {
      id: 'defect',
      title: '불량 발견',
      events: [],
      interaction: { type: INTERACTION_TYPE.CLICK_DEFECT, lotId: TODAY_LOT, holdLotIds: [TODAY_LOT] },
      explain: {
        text: '창고의 LOT-001에서 상한 계란 하나를 클릭하세요.',
        badges: [BADGES.status],
      },
    },
    {
      id: 'compare',
      title: '판 번호 vs 랏 번호',
      events: [],
      focus: { kind: 'RECALL', fromId: TODAY_LOT },
      compare: 'CONTAINER',
      explain: {
        text: '판 번호로 추적하면 T-01을 거친 LOT-002까지 끌려 나와, 아무 문제 없는 한빛마트 계란까지 회수하게 됩니다. 랏 번호로 추적해야 LOT-001 30개만 정확히 잡힙니다.',
        badges: [BADGES.uniqueIdentification, BADGES.containerPolicy],
      },
    },
  ],
}
