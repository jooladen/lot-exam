// Design Ref: §5.4 현장 뷰 — 창고와 출하처별로, 소진되지 않은 랏만 보여준다.
import { LOT_STAGE } from '../domain/types'
import type { Highlight, Lot, NodeId, SimState } from '../domain/types'
import { LotCard } from './LotCard'

type FloorViewProps = {
  state: SimState
  highlight: Highlight
  pendingDefectLotId: NodeId | null
  /** v2: 클릭할 수 있는 칸 제한 (null이면 전부) */
  pendingDefectSlots: number[] | null
  /** v2: 낱개로 특정한 리콜 대상 (랏별 낱개 번호) */
  unitDetail: { lotId: NodeId; serials: string[] }[]
  onEggClick: (lotId: NodeId, slot: number) => void
}

function markedSlotsOf(lot: Lot, unitDetail: FloorViewProps['unitDetail']): number[] {
  const serials = unitDetail.find((d) => d.lotId === lot.id)?.serials ?? []
  return lot.units.flatMap((serial, slot) => (serials.includes(serial) ? [slot] : []))
}

type Area = { id: string; title: string; lots: Lot[] }

function groupByArea(state: SimState): Area[] {
  const liveLots = Object.values(state.lots).filter((lot) => lot.stage !== LOT_STAGE.CONSUMED)
  const warehouse: Area = {
    id: 'warehouse',
    title: '🏭 창고',
    lots: liveLots.filter((lot) => lot.locationId === null),
  }
  const destinations = Object.values(state.destinations).map((dest) => ({
    id: dest.id,
    title: `🚚 ${dest.name}`,
    lots: liveLots.filter((lot) => lot.locationId === dest.id),
  }))
  return [warehouse, ...destinations]
}

export function FloorView(props: FloorViewProps) {
  const { state, highlight, pendingDefectLotId, pendingDefectSlots, unitDetail, onEggClick } = props
  const areas = groupByArea(state)

  return (
    <div className="flex flex-col gap-3">
      {areas.map((area) => (
        <div key={area.id} className="rounded-lg bg-slate-100 p-3 dark:bg-slate-900/60">
          <h3 className="mb-2 text-sm font-semibold text-slate-600 dark:text-slate-300">{area.title}</h3>
          {area.lots.length === 0 ? (
            <p className="text-xs text-slate-400 dark:text-slate-500">비어 있음</p>
          ) : (
            <div className="flex flex-wrap gap-3">
              {area.lots.map((lot) => (
                <LotCard
                  key={lot.id}
                  lot={lot}
                  defectSlots={state.defects.filter((d) => d.lotId === lot.id).map((d) => d.slot)}
                  markedSlots={markedSlotsOf(lot, unitDetail)}
                  clickable={lot.id === pendingDefectLotId}
                  clickableSlots={pendingDefectSlots}
                  highlightRole={highlight[lot.id]?.role}
                  onEggClick={(slot) => onEggClick(lot.id, slot)}
                />
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
