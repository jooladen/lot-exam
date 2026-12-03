// v2 Design Ref: §1.1 — 판(용기)은 랏의 위치 속성이다. 옮겨 담아도 랏 ID는 그대로이고 계보 간선도 생기지 않는다.
// 판 하나에는 한 번에 한 랏만 담을 수 있다. 비운 판은 다른 랏이 재사용할 수 있다.
import { assertUsable, getLot, withLots } from './guards'
import { DOMAIN_ERROR_CODE, DomainError, LOT_STAGE } from './types'
import type { LoadContainerEvent, SimState } from './types'

export function applyLoadContainer(state: SimState, event: LoadContainerEvent): SimState {
  const lot = getLot(state, event.lotId)
  assertUsable(lot)
  const occupant = Object.values(state.lots).find(
    (other) =>
      other.id !== lot.id && other.containerId === event.containerId && other.stage !== LOT_STAGE.CONSUMED,
  )
  if (occupant) {
    throw new DomainError(
      DOMAIN_ERROR_CODE.CONTAINER_OCCUPIED,
      `판 ${event.containerId}에 이미 ${occupant.id}가 담겨 있습니다`,
    )
  }
  const next = withLots(state, [{ ...lot, containerId: event.containerId }])
  return { ...next, containerLog: [...state.containerLog, { containerId: event.containerId, lotId: lot.id }] }
}
