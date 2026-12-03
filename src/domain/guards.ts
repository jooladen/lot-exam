// 이벤트 적용 함수들이 함께 쓰는 검증·생성 헬퍼 (v2 Design Ref: §3.5 파일 분리)
import { DOMAIN_ERROR_CODE, DomainError, LOT_QUALITY, LOT_STAGE } from './types'
import type { GenealogyEdge, Lot, LotQuality, NodeId, SimState } from './types'

const USABLE_QUALITIES: readonly LotQuality[] = [LOT_QUALITY.OK, LOT_QUALITY.RELEASED]

export function getLot(state: SimState, lotId: NodeId): Lot {
  const lot = state.lots[lotId]
  if (!lot) throw new DomainError(DOMAIN_ERROR_CODE.LOT_NOT_FOUND, `랏 ${lotId}을(를) 찾을 수 없습니다`)
  return lot
}

/** Hold되었거나 이미 출하·소진된 랏은 쪼개기·합치기·소비·출하·판 옮기기를 할 수 없다 */
export function assertUsable(lot: Lot): void {
  if (lot.stage === LOT_STAGE.IN_STOCK && USABLE_QUALITIES.includes(lot.quality)) return
  throw new DomainError(
    DOMAIN_ERROR_CODE.LOT_NOT_USABLE,
    `${lot.id}는 ${lot.stage}/${lot.quality} 상태라 사용할 수 없습니다`,
  )
}

export function assertNewLotId(state: SimState, lotId: NodeId): void {
  if (!state.lots[lotId]) return
  throw new DomainError(DOMAIN_ERROR_CODE.DUPLICATE_ID, `랏 ID ${lotId}가 이미 있습니다`)
}

export function assertPositive(qty: number, context: string): void {
  if (Number.isInteger(qty) && qty > 0) return
  throw new DomainError(DOMAIN_ERROR_CODE.INVALID_QTY, `수량이 맞지 않습니다 (${context}: ${qty})`)
}

type LotBase = Pick<Lot, 'id' | 'kind' | 'itemName' | 'unit' | 'qty'>
type LotExtras = Partial<Pick<Lot, 'shellCode' | 'units'>>

export function newLot(base: LotBase, extras: LotExtras = {}): Lot {
  return {
    ...base,
    stage: LOT_STAGE.IN_STOCK,
    quality: LOT_QUALITY.OK,
    locationId: null,
    containerId: null,
    shellCode: extras.shellCode ?? null,
    units: extras.units ?? [],
  }
}

export function withLots(state: SimState, lots: Lot[], edges: GenealogyEdge[] = []): SimState {
  const nextLots = { ...state.lots }
  for (const lot of lots) nextLots[lot.id] = lot
  return { ...state, lots: nextLots, edges: [...state.edges, ...edges] }
}
