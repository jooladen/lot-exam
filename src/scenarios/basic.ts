// Design Ref: §5.5 기본 시나리오 (FR-01~07) — ISO 공통 개념: 식별 → 상태 → 양방향 추적 → 판정
import { BADGES, DEST_HAPPY, FARM_SUNNY, ev } from './common'
import { INTERACTION_TYPE, SCENARIO_ID } from './types'
import type { Scenario } from './types'

const PARENT = 'LOT-001'
const CHILD_A = 'LOT-001-A'
const CHILD_B = 'LOT-001-B'

export const basicScenario: Scenario = {
  id: SCENARIO_ID.BASIC,
  title: '기본: 쪼개기와 추적',
  takeaway: '쪼개면 형제가 생긴다 — 문제 하나가 형제 랏까지 번진다',
  summary: '30구 한 판을 15개씩 쪼갠 뒤, 상한 계란 하나로 농장까지 거슬러 올라가고 형제 랏까지 찾아냅니다.',
  layout: {
    [FARM_SUNNY.id]: { x: 320, y: 40 },
    [PARENT]: { x: 320, y: 130 },
    [CHILD_A]: { x: 190, y: 230 },
    [CHILD_B]: { x: 450, y: 230 },
    [DEST_HAPPY.id]: { x: 450, y: 330 },
  },
  steps: [
    {
      id: 'receive',
      title: '입고',
      events: [ev.receive(FARM_SUNNY, PARENT)],
      explain: {
        text: '햇살농장에서 계란 30개 한 판이 들어왔습니다. 이 판에 LOT-001이라는 고유 이름표를 붙이는 것이 랏 관리의 시작입니다.',
        badges: [BADGES.identification, BADGES.materialLot],
      },
    },
    {
      id: 'split',
      title: '쪼개기 (Split)',
      events: [ev.splitHalf(PARENT)],
      explain: {
        text: '30개 판을 15개씩 두 판으로 나눴습니다. 자식 랏 LOT-001-A와 LOT-001-B에는 "부모는 LOT-001"이라는 족보가 남습니다.',
        badges: [BADGES.sublot, BADGES.splitPolicy],
      },
    },
    {
      id: 'ship',
      title: '출하',
      events: [ev.ship(CHILD_B, DEST_HAPPY)],
      explain: {
        text: 'LOT-001-B는 행복마트로 출하됐습니다. 추적성은 "어디서 왔나"뿐 아니라 "지금 어디 있나"까지 포함합니다.',
        badges: [BADGES.traceability],
      },
    },
    {
      id: 'defect',
      title: '상한 계란 발견',
      events: [],
      interaction: { type: INTERACTION_TYPE.CLICK_DEFECT, lotId: CHILD_A, holdLotIds: [CHILD_A] },
      explain: {
        text: '창고의 LOT-001-A에서 상한 계란 하나를 클릭하세요. 그 판 전체가 ⏸ Hold되는데, Hold는 "불량 확정"이 아니라 "조사가 끝날 때까지 사용 금지"입니다.',
        badges: [BADGES.status],
      },
    },
    {
      id: 'backward',
      title: '역추적 (One step back)',
      events: [],
      focus: { kind: 'BACKWARD', fromId: CHILD_A },
      explain: {
        text: 'LOT-001-A가 어디서 왔는지 한 단계씩 거슬러 올라갑니다. LOT-001을 거쳐 원인 후보인 햇살농장에 도달합니다.',
        badges: [BADGES.oneStepBack],
      },
    },
    {
      id: 'recall',
      title: '정추적·리콜 범위 (One step forward)',
      events: [ev.hold([CHILD_B])],
      focus: { kind: 'RECALL', fromId: CHILD_A },
      explain: {
        text: '같은 부모에서 나온 형제 LOT-001-B도 같은 위험을 안고 있습니다. 이미 마트에 간 B까지 판매를 멈춰야 하고, 이것이 리콜 범위입니다.',
        badges: [BADGES.oneStepForward, BADGES.recallDepth],
      },
    },
    {
      id: 'disposition',
      title: '판정 (Disposition)',
      events: [],
      interaction: { type: INTERACTION_TYPE.CHOOSE_DISPOSITION, lotIds: [CHILD_A, CHILD_B] },
      explain: {
        text: '조사를 마치고 Hold된 두 랏의 처리를 결정합니다. 아래에서 폐기, 선별 후 출고, 반품 중 하나를 고르세요.',
        badges: [BADGES.nonconforming, BADGES.dispositionAuthority],
      },
    },
  ],
}
