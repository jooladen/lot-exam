import { formatShellCode } from '../domain/describe'
import { LOT_KIND } from '../domain/types'
import type { HighlightRole, Lot } from '../domain/types'
import { EggGrid } from './EggGrid'
import { HIGHLIGHT_LABEL, LOT_CARD_BORDER, QUALITY_STYLE } from './statusStyle'

type LotCardProps = {
  lot: Lot
  defectSlots: number[]
  markedSlots: number[]
  clickable: boolean
  clickableSlots: number[] | null
  highlightRole: HighlightRole | undefined
  onEggClick: (slot: number) => void
}

/** v2: 알마다 보여줄 번호. 낱개 번호가 있으면 그것, 없으면 모든 알에 같은 껍데기 번호 */
function eggLabelsOf(lot: Lot): string[] {
  if (lot.units.length > 0) return lot.units.map((serial) => `낱개 번호 ${serial}`)
  if (!lot.shellCode) return []
  return Array.from({ length: lot.qty }, () => `껍데기 번호 ${formatShellCode(lot.shellCode ?? '')} (모든 알 동일)`)
}

/** v2: 이 랏에 붙은 번호를 한 줄로 설명한다 (낱개 번호가 있으면 범위, 없으면 껍데기 번호) */
function NumberLine({ lot }: { lot: Lot }) {
  if (lot.units.length > 0) {
    return (
      <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
        🔢 낱개 번호 <span className="font-mono">{lot.units[0]}</span> ~{' '}
        <span className="font-mono">{lot.units.at(-1)}</span> (알마다 다름)
      </p>
    )
  }
  if (!lot.shellCode) return null
  return (
    <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
      🥚 껍데기 번호 <span className="font-mono">{formatShellCode(lot.shellCode)}</span> · 모든 알 동일
    </p>
  )
}

export function LotCard(props: LotCardProps) {
  const { lot, defectSlots, markedSlots, clickable, clickableSlots, highlightRole, onEggClick } = props
  const quality = QUALITY_STYLE[lot.quality]

  return (
    <article
      data-lot-id={lot.id}
      className={`rounded-lg border-2 bg-white p-3 dark:bg-slate-950 ${LOT_CARD_BORDER[lot.quality]}`}
    >
      <header className="mb-2 flex flex-wrap items-center gap-2">
        <span className="font-mono text-sm font-bold">{lot.id}</span>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {lot.itemName} {lot.qty}
          {lot.unit}
        </span>
        {lot.containerId && (
          <span
            data-testid="container-chip"
            className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-700"
          >
            🧺 {lot.containerId}
          </span>
        )}
        {quality && (
          <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${quality.className}`}>
            {quality.icon} {quality.label}
          </span>
        )}
        {highlightRole && (
          <span className="text-xs text-amber-700 dark:text-amber-300">{HIGHLIGHT_LABEL[highlightRole]}</span>
        )}
      </header>
      <EggGrid
        qty={lot.qty}
        isProduct={lot.kind === LOT_KIND.PRODUCT}
        defectSlots={defectSlots}
        markedSlots={markedSlots}
        clickable={clickable}
        clickableSlots={clickableSlots}
        eggLabels={eggLabelsOf(lot)}
        onEggClick={onEggClick}
      />
      <NumberLine lot={lot} />
      {clickable && <p className="mt-2 text-xs font-semibold text-red-600 dark:text-red-400">👆 하나를 클릭하세요</p>}
    </article>
  )
}
