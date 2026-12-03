// 수량만큼 계란(제품은 "말이" 표시)을 격자로 그린다. 클릭 가능할 때만 버튼으로 렌더링한다.
// 제품 아이콘은 이모지(🍳)가 환경에 따라 다르게 보여서 텍스트 표시를 쓴다.
const WIDE_TRAY_COLUMNS = 6
const DEFAULT_COLUMNS = 5

type EggGridProps = {
  qty: number
  isProduct: boolean
  defectSlots: number[]
  /** v2: 낱개 리콜 대상 알 (노란 테두리) */
  markedSlots: number[]
  clickable: boolean
  /** v2: 클릭할 수 있는 칸 (null이면 전부) */
  clickableSlots: number[] | null
  /** v2: 알마다 마우스를 올리면 보이는 번호 (낱개 번호 또는 껍데기 번호) */
  eggLabels: string[]
  onEggClick: (slot: number) => void
}

function columnsFor(qty: number): number {
  return qty % WIDE_TRAY_COLUMNS === 0 && qty > WIDE_TRAY_COLUMNS ? WIDE_TRAY_COLUMNS : DEFAULT_COLUMNS
}

export function EggGrid(props: EggGridProps) {
  const { qty, isProduct, defectSlots, markedSlots, clickable, clickableSlots, eggLabels, onEggClick } = props
  const slots = Array.from({ length: qty }, (_, slot) => slot)
  const glyph = isProduct ? <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300">말이</span> : '🥚'

  return (
    <div className="grid w-fit gap-1" style={{ gridTemplateColumns: `repeat(${columnsFor(qty)}, minmax(0, 1fr))` }}>
      {slots.map((slot) => {
        const isDefect = defectSlots.includes(slot)
        const shape = isProduct ? 'rounded-md' : 'rounded-full'
        const base = `flex size-7 items-center justify-center text-base leading-none ${shape}`
        const productTone = 'bg-amber-200 dark:bg-amber-500/30'
        const normalTone = isProduct ? productTone : 'bg-amber-50 dark:bg-slate-800'
        const isMarked = markedSlots.includes(slot)
        const markedTone = 'bg-amber-100 ring-2 ring-amber-500 dark:bg-amber-900'
        const tone = isDefect ? 'bg-red-200 ring-2 ring-red-500 dark:bg-red-900' : isMarked ? markedTone : normalTone
        const isSlotClickable = clickable && (clickableSlots === null || clickableSlots.includes(slot))
        if (!isSlotClickable) {
          const label = isDefect ? '상한 계란' : isMarked ? '리콜 대상 알' : undefined
          return (
            <span key={slot} className={`${base} ${tone}`} aria-label={label} title={eggLabels[slot]}>
              {isDefect ? '💀' : glyph}
            </span>
          )
        }
        return (
          <button
            key={slot}
            type="button"
            onClick={() => onEggClick(slot)}
            title={eggLabels[slot]}
            aria-label={`${slot + 1}번 칸 클릭해 불량 표시`}
            className={`${base} ${tone} animate-pulse cursor-pointer ring-1 ring-red-300 hover:scale-110 hover:ring-red-500 dark:ring-red-700`}
          >
            {glyph}
          </button>
        )
      })}
    </div>
  )
}
