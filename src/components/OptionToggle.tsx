// 카드별 선택 토글 (C: 잔량 정책, D: 번호 방식·원인). 1차 PolicyToggle을 일반화했다.
type OptionToggleProps<T extends string> = {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

export function OptionToggle<T extends string>({ label, options, value, onChange }: OptionToggleProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-orange-300 p-1 dark:border-orange-700"
    >
      <span className="px-2 text-xs font-semibold text-orange-700 dark:text-orange-300">🏢 {label}</span>
      {options.map((option) => {
        const isActive = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => onChange(option.value)}
            className={`rounded-md px-2 py-1 text-xs font-medium ${
              isActive ? 'bg-orange-500 text-white' : 'hover:bg-orange-50 dark:hover:bg-orange-500/10'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
