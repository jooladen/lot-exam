// Design Ref: §3.1, §3.4 — 상태는 이벤트를 처음부터 재생해서 만든다(event sourcing).
// 규칙 위반은 DomainError로 던지고, 상태는 항상 새 객체로 돌려준다.
// v2: 소비·품질·용기 이벤트는 파일을 나눠 처리한다 (300줄 제한)
import { applyConsume } from './applyConsume'
import { applyLoadContainer } from './applyContainer'
import { applyDefectFound, applyDisposition, applyHold } from './applyQuality'
import { assertNewLotId, assertPositive, assertUsable, getLot, newLot, withLots } from './guards'
import { DOMAIN_ERROR_CODE, DomainError, EDGE_TYPE, EGG_ITEM, EVENT_TYPE, LOT_KIND, LOT_STAGE } from './types'
import type { LotEvent, MergeEvent, ReceiveEvent, ShipEvent, SimState, SplitEvent } from './types'

export { getLot } from './guards'

const MIN_MERGE_INPUTS = 2

export function createEmptyState(): SimState {
  return { farms: {}, destinations: {}, lots: {}, edges: [], defects: [], containerLog: [] }
}

export function replay(events: readonly LotEvent[]): SimState {
  return events.reduce(applyEvent, createEmptyState())
}

export function applyEvent(state: SimState, event: LotEvent): SimState {
  switch (event.type) {
    case EVENT_TYPE.RECEIVE:
      return applyReceive(state, event)
    case EVENT_TYPE.SPLIT:
      return applySplit(state, event)
    case EVENT_TYPE.MERGE:
      return applyMerge(state, event)
    case EVENT_TYPE.CONSUME:
      return applyConsume(state, event)
    case EVENT_TYPE.SHIP:
      return applyShip(state, event)
    case EVENT_TYPE.DEFECT_FOUND:
      return applyDefectFound(state, event)
    case EVENT_TYPE.HOLD:
      return applyHold(state, event)
    case EVENT_TYPE.DISPOSITION:
      return applyDisposition(state, event)
    case EVENT_TYPE.LOAD_CONTAINER:
      return applyLoadContainer(state, event)
  }
}

function applyReceive(state: SimState, event: ReceiveEvent): SimState {
  assertNewLotId(state, event.lotId)
  assertPositive(event.qty, `${event.lotId} 입고`)
  const serials = event.serials ?? []
  if (serials.length > 0 && serials.length !== event.qty) {
    throw new DomainError(
      DOMAIN_ERROR_CODE.INVALID_QTY,
      `수량이 맞지 않습니다 (${event.lotId} ${event.qty}개 ≠ 낱개 번호 ${serials.length}개)`,
    )
  }
  const lot = newLot(
    { id: event.lotId, kind: LOT_KIND.RAW, ...EGG_ITEM, qty: event.qty },
    { shellCode: event.shellCode ?? null, units: serials },
  )
  const edge = { from: event.farm.id, to: lot.id, type: EDGE_TYPE.RECEIVE, qty: event.qty }
  const next = withLots(state, [lot], [edge])
  return { ...next, farms: { ...state.farms, [event.farm.id]: event.farm } }
}

// v2 Design Ref: §3.3 — 낱개 번호는 앞에서부터 각 파트 수량만큼 순서대로 나눈다
function applySplit(state: SimState, event: SplitEvent): SimState {
  const parent = getLot(state, event.fromLotId)
  assertUsable(parent)
  const total = event.parts.reduce((sum, part) => sum + part.qty, 0)
  if (total !== parent.qty) {
    throw new DomainError(
      DOMAIN_ERROR_CODE.INVALID_QTY,
      `수량이 맞지 않습니다 (${parent.id} ${parent.qty} ≠ 분할 합계 ${total})`,
    )
  }
  let offset = 0
  const children = event.parts.map((part) => {
    assertNewLotId(state, part.lotId)
    assertPositive(part.qty, `${part.lotId} 분할`)
    const units = parent.units.slice(offset, offset + part.qty)
    offset += part.qty
    return newLot(
      { id: part.lotId, kind: LOT_KIND.CHILD, itemName: parent.itemName, unit: parent.unit, qty: part.qty },
      { shellCode: parent.shellCode, units },
    )
  })
  const edges = event.parts.map((part) => ({ from: parent.id, to: part.lotId, type: EDGE_TYPE.SPLIT, qty: part.qty }))
  return withLots(state, [{ ...parent, stage: LOT_STAGE.CONSUMED }, ...children], edges)
}

function applyMerge(state: SimState, event: MergeEvent): SimState {
  if (event.fromLotIds.length < MIN_MERGE_INPUTS) {
    throw new DomainError(DOMAIN_ERROR_CODE.INVALID_QTY, `합치기는 랏 ${MIN_MERGE_INPUTS}개 이상이 필요합니다`)
  }
  assertNewLotId(state, event.toLotId)
  const parents = event.fromLotIds.map((id) => getLot(state, id))
  parents.forEach(assertUsable)
  const [first] = parents
  const qty = parents.reduce((sum, lot) => sum + lot.qty, 0)
  // 껍데기 번호가 서로 다르면 합친 판에는 하나의 번호를 붙일 수 없다
  const shellCodes = new Set(parents.map((lot) => lot.shellCode))
  const merged = newLot(
    { id: event.toLotId, kind: LOT_KIND.MERGED, itemName: first.itemName, unit: first.unit, qty },
    { shellCode: shellCodes.size === 1 ? first.shellCode : null, units: parents.flatMap((lot) => lot.units) },
  )
  const edges = parents.map((lot) => ({ from: lot.id, to: merged.id, type: EDGE_TYPE.MERGE, qty: lot.qty }))
  const consumedParents = parents.map((lot) => ({ ...lot, stage: LOT_STAGE.CONSUMED }))
  return withLots(state, [...consumedParents, merged], edges)
}

function applyShip(state: SimState, event: ShipEvent): SimState {
  const lot = getLot(state, event.lotId)
  assertUsable(lot)
  const shipped = { ...lot, stage: LOT_STAGE.SHIPPED, locationId: event.destination.id }
  const edge = { from: lot.id, to: event.destination.id, type: EDGE_TYPE.SHIP, qty: lot.qty }
  const next = withLots(state, [shipped], [edge])
  return { ...next, destinations: { ...state.destinations, [event.destination.id]: event.destination } }
}
