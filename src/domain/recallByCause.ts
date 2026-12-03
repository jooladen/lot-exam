// v2 Design Ref: §3.4 — 원인에 따라 리콜 범위를 잡는다.
// 핵심: 낱개 번호(시리얼)는 "원인이 일부 알에만 있을 때"에만 범위를 줄인다.
//  - 원인이 원자재(농장) 단위 → 낱개 번호가 있어도 1차와 같은 묶음 범위
//  - 원인이 일부 알 + 낱개 번호 있음 → 그 알들만 (precision UNIT)
//  - 원인이 일부 알 + 낱개 번호 없음 → 어느 알인지 몰라 묶음 범위로 대체 (fallback)
import { getLot } from './guards'
import { computeRecallScope, findRootLotIds, sumByItem, traceBackward, unique } from './trace'
import { LOT_STAGE, RECALL_PRECISION } from './types'
import type { NodeId, RecallCause, RecallScope, SimState } from './types'

export function computeRecallForCause(state: SimState, lotId: NodeId, cause: RecallCause): RecallScope {
  const lotScope = computeRecallScope(state, lotId)
  if (cause.kind === 'LOT_ROOT') return lotScope

  const isTrackingUnits = getLot(state, lotId).units.length > 0
  if (!isTrackingUnits) return { ...lotScope, fallback: true }

  const unitDetail = Object.values(state.lots)
    .filter((lot) => lot.stage !== LOT_STAGE.CONSUMED)
    .map((lot) => ({ lot, serials: lot.units.filter((serial) => cause.serials.includes(serial)) }))
    .filter((entry) => entry.serials.length > 0)

  const affectedLots = unitDetail.map((entry) => entry.lot)
  const rootLotIds = unique(affectedLots.flatMap((lot) => findRootLotIds(state, lot.id)))
  return {
    rootLotIds,
    affectedLots,
    farmIds: unique(rootLotIds.flatMap((root) => traceBackward(state, root).farmIds)),
    destinationIds: unique(affectedLots.flatMap((lot) => (lot.locationId ? [lot.locationId] : []))),
    totalByItem: sumByItem(unitDetail.map((entry) => ({ lot: entry.lot, qty: entry.serials.length }))),
    precision: RECALL_PRECISION.UNIT,
    unitDetail: unitDetail.map((entry) => ({ lotId: entry.lot.id, serials: entry.serials })),
    fallback: false,
  }
}
