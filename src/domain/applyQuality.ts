// 품질 이벤트: 불량 발견, Hold, 판정 (Design Ref: §3.1)
import { getLot, withLots } from './guards'
import { DISPOSITION, DOMAIN_ERROR_CODE, DomainError, LOT_QUALITY, LOT_STAGE } from './types'
import type { DefectFoundEvent, DispositionEvent, HoldEvent, LotQuality, SimState } from './types'

export function applyDefectFound(state: SimState, event: DefectFoundEvent): SimState {
  const lot = getLot(state, event.lotId)
  const isValidSlot = Number.isInteger(event.slot) && event.slot >= 0 && event.slot < lot.qty
  if (!isValidSlot) {
    throw new DomainError(DOMAIN_ERROR_CODE.INVALID_QTY, `수량이 맞지 않습니다 (${lot.id}에 ${event.slot}번 칸 없음)`)
  }
  const exists = state.defects.some((d) => d.lotId === event.lotId && d.slot === event.slot)
  if (exists) return state
  return { ...state, defects: [...state.defects, { lotId: event.lotId, slot: event.slot }] }
}

export function applyHold(state: SimState, event: HoldEvent): SimState {
  const held = event.lotIds.map((id) => {
    const lot = getLot(state, id)
    if (lot.stage === LOT_STAGE.CONSUMED) {
      throw new DomainError(DOMAIN_ERROR_CODE.LOT_NOT_USABLE, `${lot.id}는 이미 소진되어 Hold할 수 없습니다`)
    }
    return { ...lot, quality: LOT_QUALITY.HOLD }
  })
  return withLots(state, held)
}

const DISPOSITION_RESULT: Record<DispositionEvent['decision'], LotQuality> = {
  [DISPOSITION.SCRAP]: LOT_QUALITY.SCRAPPED,
  [DISPOSITION.REWORK]: LOT_QUALITY.RELEASED,
  [DISPOSITION.RETURN_TO_VENDOR]: LOT_QUALITY.RETURNED,
}

// Design Ref: §3.1 — REWORK(선별 후 출고)는 불량 계란을 빼고 나머지를 출고 가능 상태로 돌린다.
// v2: 빠진 칸의 낱개 번호도 함께 제거한다.
export function applyDisposition(state: SimState, event: DispositionEvent): SimState {
  const isRework = event.decision === DISPOSITION.REWORK
  const decided = event.lotIds.map((id) => {
    const lot = getLot(state, id)
    if (lot.quality !== LOT_QUALITY.HOLD) {
      throw new DomainError(DOMAIN_ERROR_CODE.LOT_NOT_USABLE, `${lot.id}는 Hold 상태가 아니라 판정할 수 없습니다`)
    }
    const defectSlots = state.defects.filter((d) => d.lotId === id).map((d) => d.slot)
    const quality = DISPOSITION_RESULT[event.decision]
    if (!isRework) return { ...lot, quality }
    return {
      ...lot,
      quality,
      qty: lot.qty - defectSlots.length,
      units: lot.units.filter((_, index) => !defectSlots.includes(index)),
    }
  })
  const next = withLots(state, decided)
  if (!isRework) return next
  return { ...next, defects: state.defects.filter((d) => !event.lotIds.includes(d.lotId)) }
}
