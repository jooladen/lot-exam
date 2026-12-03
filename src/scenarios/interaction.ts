// 인터랙션(사용자 클릭·선택)을 도메인 이벤트로 바꾼다. 훅과 시나리오 무결성 테스트가 함께 쓴다.
import type { Disposition, LotEvent } from '../domain/types'
import { ev } from './common'
import { INTERACTION_TYPE } from './types'
import type { Interaction } from './types'

export type InteractionInput =
  | { type: typeof INTERACTION_TYPE.CLICK_DEFECT; slot: number }
  | { type: typeof INTERACTION_TYPE.CHOOSE_DISPOSITION; decision: Disposition }

export function buildInteractionEvents(interaction: Interaction, input: InteractionInput): LotEvent[] {
  if (interaction.type === INTERACTION_TYPE.CLICK_DEFECT && input.type === INTERACTION_TYPE.CLICK_DEFECT) {
    return [ev.defect(interaction.lotId, input.slot), ev.hold(interaction.holdLotIds)]
  }
  if (interaction.type === INTERACTION_TYPE.CHOOSE_DISPOSITION && input.type === INTERACTION_TYPE.CHOOSE_DISPOSITION) {
    return [ev.disposition(interaction.lotIds, input.decision)]
  }
  return []
}
