// Design Ref: §3.1 잔량 정책 — KEEP_ID는 같은 ID의 수량만 줄이고, NEW_ID는 원래 랏을 닫고 새 ID를 만든다.
// v2: 낱개 번호는 앞에서부터 소비하고, 남은 번호는 잔량을 따라간다.
import { assertNewLotId, assertPositive, assertUsable, getLot, newLot, withLots } from './guards'
import { DOMAIN_ERROR_CODE, DomainError, EDGE_TYPE, LOT_KIND, LOT_STAGE, REMAINDER_POLICY } from './types'
import type { ConsumeEvent, GenealogyEdge, Lot, LotQty, NodeId, RemainderPolicy, SimState } from './types'

const REMAINDER_SUFFIX = '-R'

function nextRemainderId(state: SimState, lotId: NodeId): NodeId {
  let seq = 1
  while (state.lots[`${lotId}${REMAINDER_SUFFIX}${seq}`]) seq += 1
  return `${lotId}${REMAINDER_SUFFIX}${seq}`
}

export function applyConsume(state: SimState, event: ConsumeEvent): SimState {
  const { product } = event
  assertNewLotId(state, product.lotId)
  assertPositive(product.qty, `${product.lotId} 생산`)
  const productLot = newLot({
    id: product.lotId,
    kind: LOT_KIND.PRODUCT,
    itemName: product.itemName,
    unit: product.unit,
    qty: product.qty,
  })
  const results = event.inputs.map((input) => consumeFromLot(state, input, product.lotId, event.remainderPolicy))
  return withLots(
    state,
    [productLot, ...results.flatMap((r) => r.lots)],
    results.flatMap((r) => r.edges),
  )
}

function consumeFromLot(
  state: SimState,
  input: LotQty,
  productLotId: NodeId,
  policy: RemainderPolicy,
): { lots: Lot[]; edges: GenealogyEdge[] } {
  const lot = getLot(state, input.lotId)
  assertUsable(lot)
  assertPositive(input.qty, `${lot.id} 투입`)
  if (input.qty > lot.qty) {
    throw new DomainError(
      DOMAIN_ERROR_CODE.INVALID_QTY,
      `수량이 맞지 않습니다 (${lot.id} 보유 ${lot.qty} < 투입 ${input.qty})`,
    )
  }
  const consumeEdge = { from: lot.id, to: productLotId, type: EDGE_TYPE.CONSUME, qty: input.qty }
  const remaining = lot.qty - input.qty
  const remainingUnits = lot.units.slice(input.qty)
  if (remaining === 0) return { lots: [{ ...lot, stage: LOT_STAGE.CONSUMED }], edges: [consumeEdge] }
  if (policy === REMAINDER_POLICY.KEEP_ID) {
    return { lots: [{ ...lot, qty: remaining, units: remainingUnits }], edges: [consumeEdge] }
  }

  const remainderId = nextRemainderId(state, lot.id)
  const remainder = newLot(
    { id: remainderId, kind: LOT_KIND.REMAINDER, itemName: lot.itemName, unit: lot.unit, qty: remaining },
    { shellCode: lot.shellCode, units: remainingUnits },
  )
  return {
    lots: [{ ...lot, stage: LOT_STAGE.CONSUMED }, { ...remainder, containerId: lot.containerId }],
    edges: [consumeEdge, { from: lot.id, to: remainderId, type: EDGE_TYPE.REMAINDER, qty: remaining }],
  }
}
