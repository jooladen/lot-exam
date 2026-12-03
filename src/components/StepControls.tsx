type StepControlsProps = {
  stepIndex: number
  stepCount: number
  title: string
  canPrev: boolean
  canNext: boolean
  isInteractionPending: boolean
  onPrev: () => void
  onNext: () => void
  onReset: () => void
}

const buttonClass =
  'rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:hover:bg-slate-800'

export function StepControls(props: StepControlsProps) {
  const { stepIndex, stepCount, title, canPrev, canNext, isInteractionPending, onPrev, onNext, onReset } = props
  const isLast = stepIndex === stepCount - 1

  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="font-semibold">
        <span className="mr-2 rounded bg-slate-200 px-2 py-0.5 font-mono text-xs dark:bg-slate-800">
          스텝 {stepIndex + 1} / {stepCount}
        </span>
        {title}
      </p>
      <div className="flex gap-2">
        <button type="button" className={buttonClass} onClick={onPrev} disabled={!canPrev}>
          ◀ 이전
        </button>
        <button
          type="button"
          className={`${buttonClass} border-sky-500 bg-sky-600 text-white hover:bg-sky-700 dark:hover:bg-sky-700`}
          onClick={onNext}
          disabled={!canNext}
        >
          다음 ▶
        </button>
        <button type="button" className={buttonClass} onClick={onReset}>
          ⟲ 처음부터
        </button>
      </div>
      {isInteractionPending && (
        <span className="text-xs text-red-600 dark:text-red-400">먼저 아래 안내대로 행동해야 다음으로 넘어갑니다</span>
      )}
      {isLast && !isInteractionPending && (
        <span className="text-xs text-emerald-600 dark:text-emerald-400">✓ 마지막 스텝입니다. 다른 시나리오 탭도 해보세요</span>
      )}
    </div>
  )
}
