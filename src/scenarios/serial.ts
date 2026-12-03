// v2 Design Ref: §5.4 카드 D — 낱개 번호(시리얼) vs 묶음 번호(껍데기 번호)
// 번호 방식 × 원인 조합: 낱개 번호 + 세척기 고장(일부 알)일 때만 8개, 나머지는 30개
import { CAUSE, TRACKING } from '../domain/types'
import type { Cause, RecallCause, Tracking } from '../domain/types'
import { BADGES, DEST_HAPPY, FARM_SUNNY, TRAY_SIZE, ev } from './common'
import { INTERACTION_TYPE, SCENARIO_ID } from './types'
import type { Scenario } from './types'

const PARENT = 'LOT-001'
const CHILD_A = 'LOT-001-A'
const CHILD_B = 'LOT-001-B'
const SHELL_CODE = '1030A12342'
const SERIAL_DIGITS = 2
/** 세척기가 20분 동안 고장 난 사이에 씻긴 알: 11~18번 (분할 후 A에 5알, B에 3알) */
const WASHER_FIRST = 11
const WASHER_LAST = 18
const HALF_TRAY_SIZE = TRAY_SIZE / 2
/** 불량 발견은 세척기 고장 범위 안의 알(A의 11~15번 = 칸 10~14)에서만 일어나야 이야기가 맞는다 */
const DEFECT_SLOTS_IN_A = Array.from({ length: HALF_TRAY_SIZE - WASHER_FIRST + 1 }, (_, i) => WASHER_FIRST - 1 + i)

export const SERIAL_SCENARIO_TITLE = 'D. 낱개 번호'

const serialOf = (n: number) => `S-001-${String(n).padStart(SERIAL_DIGITS, '0')}`
export const ALL_SERIALS = Array.from({ length: TRAY_SIZE }, (_, i) => serialOf(i + 1))
export const WASHER_SERIALS = ALL_SERIALS.slice(WASHER_FIRST - 1, WASHER_LAST)

const CAUSE_OF: Record<Cause, RecallCause> = {
  [CAUSE.FARM_FEED]: { kind: 'LOT_ROOT' },
  [CAUSE.WASHER_FAULT]: { kind: 'UNITS', serials: WASHER_SERIALS },
}

const RECEIVE_TEXT: Record<Tracking, string> = {
  [TRACKING.LOT]:
    '껍데기에 1030 A1234 2가 찍힌 계란 30개가 들어왔습니다. 30알 모두 같은 숫자라서, 이 번호는 "이 알"이 아니라 "이 묶음"을 가리킵니다.',
  [TRACKING.SERIAL]:
    '껍데기 번호와 별도로 알마다 S-001-01 ~ S-001-30 낱개 번호를 붙였습니다. 이제 "이 알"을 하나하나 구분할 수 있지만, 번호를 찍고 기록하는 일이 30배가 됩니다.',
}

const RECALL_TEXT: Record<Cause, string> = {
  [CAUSE.FARM_FEED]:
    '조사해 보니 농장 사료가 원인이었습니다. 30알 모두 같은 사료를 먹은 닭이 낳았으니, 낱개 번호가 있어도 30알 전부 회수합니다.',
  [CAUSE.WASHER_FAULT]:
    '조사해 보니 세척기가 20분 동안 고장 나 11~18번째로 씻긴 알만 문제였습니다. 낱개 번호가 있으면 그 8알만, 없으면 어느 알인지 몰라 30알 전부 회수합니다.',
}

export function buildSerialScenario(tracking: Tracking, cause: Cause): Scenario {
  const marks = { shellCode: SHELL_CODE, serials: tracking === TRACKING.SERIAL ? ALL_SERIALS : undefined }
  return {
    id: SCENARIO_ID.SERIAL,
    title: SERIAL_SCENARIO_TITLE,
    takeaway: "낱개 번호는 원인이 '일부 알'일 때만 리콜을 줄인다",
    summary: '위의 두 토글(번호 방식, 원인)을 바꿔가며 리콜 범위가 언제 줄어드는지 확인하세요. 4가지 조합 중 하나만 다릅니다.',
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
        title: '입고: 껍데기 번호',
        events: [ev.receive(FARM_SUNNY, PARENT, TRAY_SIZE, marks)],
        explain: { text: RECEIVE_TEXT[tracking], badges: [BADGES.shellMarking, BADGES.uniqueIdentification] },
      },
      {
        id: 'split-ship',
        title: '쪼개기·출하',
        events: [ev.splitHalf(PARENT), ev.ship(CHILD_B, DEST_HAPPY)],
        explain: {
          text: '15개씩 나누고 B는 행복마트로 보냈습니다. 낱개 번호 모드라면 A에는 01~15번, B에는 16~30번 알이 들어 있습니다.',
          badges: [BADGES.sublot],
        },
      },
      {
        id: 'defect',
        title: '불량 발견',
        events: [],
        interaction: {
          type: INTERACTION_TYPE.CLICK_DEFECT,
          lotId: CHILD_A,
          holdLotIds: [CHILD_A],
          allowedSlots: DEFECT_SLOTS_IN_A,
        },
        explain: {
          text: '창고의 LOT-001-A 맨 아래 줄에서 상한 계란 하나를 클릭하세요. 원인은 다음 스텝에서 밝혀집니다.',
          badges: [BADGES.status],
        },
      },
      {
        id: 'recall',
        title: '원인과 리콜 범위',
        events: [ev.hold([CHILD_B])],
        focus: { kind: 'RECALL', fromId: CHILD_A, cause: CAUSE_OF[cause] },
        explain: { text: RECALL_TEXT[cause], badges: [BADGES.causeInvestigation, BADGES.oneStepForward] },
      },
      {
        id: 'lesson',
        title: '정리: 누가 낱개 번호를 쓰나',
        events: [],
        explain: {
          text: '4가지 조합 중 "낱개 번호 + 일부 알 원인"만 30개가 8개로 줄어듭니다. 그래서 개체 결함이 치명적인 업종만 낱개 번호 비용을 냅니다.',
          badges: [BADGES.serialCost],
        },
      },
    ],
  }
}
