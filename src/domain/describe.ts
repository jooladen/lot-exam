// Design Ref: §3.3 describeEvent — 이벤트 로그에 보여줄 한국어 문장
import { DISPOSITION, EVENT_TYPE, REMAINDER_POLICY } from './types'
import type { Disposition, LotEvent, LotQty, RemainderPolicy } from './types'

export const DISPOSITION_LABEL: Record<Disposition, string> = {
  [DISPOSITION.SCRAP]: '폐기',
  [DISPOSITION.REWORK]: '선별 후 출고',
  [DISPOSITION.RETURN_TO_VENDOR]: '반품',
}

export const REMAINDER_POLICY_LABEL: Record<RemainderPolicy, string> = {
  [REMAINDER_POLICY.KEEP_ID]: '같은 ID 유지',
  [REMAINDER_POLICY.NEW_ID]: '새 ID 부여',
}

const formatLotQty = (items: LotQty[]) => items.map((p) => `${p.lotId}(${p.qty})`).join(', ')

const SHELL_DATE_LENGTH = 4
const SHELL_FARM_LENGTH = 5

/** 난각 표시 10자리를 "산란일자 농장고유번호 사육환경"으로 띄어 쓴다. 예: 1030A12342 → 1030 A1234 2 */
export function formatShellCode(code: string): string {
  const date = code.slice(0, SHELL_DATE_LENGTH)
  const farm = code.slice(SHELL_DATE_LENGTH, SHELL_DATE_LENGTH + SHELL_FARM_LENGTH)
  const husbandry = code.slice(SHELL_DATE_LENGTH + SHELL_FARM_LENGTH)
  return `${date} ${farm} ${husbandry}`
}

export function describeEvent(event: LotEvent): string {
  switch (event.type) {
    case EVENT_TYPE.RECEIVE: {
      const base = `입고: ${event.farm.name}(${event.farm.code}) → ${event.lotId} 계란 ${event.qty}개`
      const serialNote = event.serials?.length ? ' · 알마다 낱개 번호' : ''
      return event.shellCode ? `${base} · 껍데기 번호 ${formatShellCode(event.shellCode)}${serialNote}` : base
    }
    case EVENT_TYPE.SPLIT:
      return `분할: ${event.fromLotId} → ${formatLotQty(event.parts)}`
    case EVENT_TYPE.MERGE:
      return `합치기: ${event.fromLotIds.join(' + ')} → ${event.toLotId}`
    case EVENT_TYPE.CONSUME:
      return `소비: ${formatLotQty(event.inputs)} → ${event.product.lotId} ${event.product.itemName} ${event.product.qty}${event.product.unit} (잔량이 남으면 ${REMAINDER_POLICY_LABEL[event.remainderPolicy]})`
    case EVENT_TYPE.SHIP:
      return `출하: ${event.lotId} → ${event.destination.name}`
    case EVENT_TYPE.DEFECT_FOUND:
      return `불량 발견: ${event.lotId}의 ${event.slot + 1}번 칸`
    case EVENT_TYPE.HOLD:
      return `Hold: ${event.lotIds.join(', ')} (사용·출하 금지)`
    case EVENT_TYPE.DISPOSITION:
      return `판정: ${event.lotIds.join(', ')} → ${DISPOSITION_LABEL[event.decision]}`
    case EVENT_TYPE.LOAD_CONTAINER:
      return `판 담기: ${event.lotId} → 🧺 ${event.containerId} (랏 이름표는 그대로)`
  }
}
