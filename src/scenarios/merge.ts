// Design Ref: §5.5 카드 A Merge (FR-08) — 부모가 둘이 되면(DAG) 원인 후보와 리콜 범위가 함께 커진다.
import { BADGES, DEST_HANBIT, DEST_HAPPY, FARM_GREEN, FARM_SUNNY, company, ev } from './common'
import { INTERACTION_TYPE, SCENARIO_ID } from './types'
import type { Scenario } from './types'

const SUNNY_LOT = 'LOT-001'
const GREEN_LOT = 'LOT-002'
const MERGED = 'LOT-M01'

const MERGE_POLICY = company(
  'Merge 허용 여부',
  'Merge를 허용할지, 같은 농장·같은 날짜끼리만 허용할지, 허용하되 구성 비율을 기록할지는 회사 정책이다. 표준은 "추적 가능해야 한다"는 결과만 요구한다.',
)

export const mergeScenario: Scenario = {
  id: SCENARIO_ID.MERGE,
  title: 'A. 합치기 (Merge)',
  takeaway: '합치면 부모가 늘어난다 — 원인 후보와 리콜 범위가 함께 커진다',
  summary: '두 농장의 반판을 한 판으로 합치면, 상한 계란 하나가 두 농장과 두 마트를 모두 의심하게 만듭니다.',
  layout: {
    [FARM_SUNNY.id]: { x: 170, y: 40 },
    [FARM_GREEN.id]: { x: 470, y: 40 },
    [SUNNY_LOT]: { x: 170, y: 120 },
    [GREEN_LOT]: { x: 470, y: 120 },
    [`${SUNNY_LOT}-A`]: { x: 80, y: 210 },
    [`${SUNNY_LOT}-B`]: { x: 250, y: 210 },
    [`${GREEN_LOT}-A`]: { x: 390, y: 210 },
    [`${GREEN_LOT}-B`]: { x: 560, y: 210 },
    [MERGED]: { x: 320, y: 300 },
    [DEST_HAPPY.id]: { x: 80, y: 300 },
    [DEST_HANBIT.id]: { x: 560, y: 300 },
  },
  steps: [
    {
      id: 'receive',
      title: '두 농장 입고',
      events: [ev.receive(FARM_SUNNY, SUNNY_LOT), ev.receive(FARM_GREEN, GREEN_LOT)],
      explain: {
        text: '햇살농장(LOT-001)과 푸른농장(LOT-002)에서 각각 30개 한 판씩 들어왔습니다. 농장이 다르면 랏도 다릅니다.',
        badges: [BADGES.identification],
      },
    },
    {
      id: 'split',
      title: '각각 쪼개기',
      events: [ev.splitHalf(SUNNY_LOT), ev.splitHalf(GREEN_LOT)],
      explain: {
        text: '두 판을 각각 15개씩 나눴습니다. 이제 반판 4개가 있고, 각자 자기 부모를 기억합니다.',
        badges: [BADGES.sublot],
      },
    },
    {
      id: 'merge',
      title: '반판 합치기 (Merge)',
      events: [
        ev.merge([`${SUNNY_LOT}-B`, `${GREEN_LOT}-A`], MERGED),
        ev.ship(`${SUNNY_LOT}-A`, DEST_HAPPY),
        ev.ship(`${GREEN_LOT}-B`, DEST_HANBIT),
      ],
      explain: {
        text: '햇살농장 반판(001-B)과 푸른농장 반판(002-A)을 한 판 LOT-M01로 합쳤습니다. 나머지 반판은 각각 다른 마트로 출하됐습니다.',
        badges: [MERGE_POLICY],
      },
    },
    {
      id: 'defect',
      title: '상한 계란 발견',
      events: [],
      interaction: { type: INTERACTION_TYPE.CLICK_DEFECT, lotId: MERGED, holdLotIds: [MERGED] },
      explain: {
        text: '합친 판 LOT-M01에서 상한 계란 하나를 클릭하세요. 이 계란이 어느 농장 것인지는 알 수 없습니다.',
        badges: [BADGES.status],
      },
    },
    {
      id: 'backward',
      title: '역추적: 길이 두 갈래',
      events: [],
      focus: { kind: 'BACKWARD', fromId: MERGED },
      explain: {
        text: 'LOT-M01은 부모가 둘이라 역추적 길이 두 갈래로 갈라집니다. 원인 후보 농장이 1곳이 아니라 2곳이 됩니다.',
        badges: [BADGES.oneStepBack],
      },
    },
    {
      id: 'recall',
      title: '리콜 범위: 2배',
      events: [ev.hold([`${SUNNY_LOT}-A`, `${GREEN_LOT}-B`])],
      focus: { kind: 'RECALL', fromId: MERGED },
      explain: {
        text: '두 농장에서 나온 형제 반판까지 모두 위험해졌습니다. 행복마트와 한빛마트 두 곳 모두 판매를 멈춰야 합니다.',
        badges: [BADGES.oneStepForward, BADGES.recallDepth],
      },
    },
    {
      id: 'lesson',
      title: '회사들의 선택',
      events: [],
      explain: {
        text: 'Merge 한 번으로 리콜 범위가 계란 30개에서 60개로, 농장 1곳에서 2곳으로 커졌습니다. 그래서 회사마다 "Merge 금지", "같은 농장끼리만 허용", "허용하되 구성 비율 기록" 중 하나를 고릅니다.',
        badges: [MERGE_POLICY],
      },
    },
  ],
}
