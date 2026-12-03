// 족보 뷰 범례: 간선 모양과 하이라이트 색의 의미
const ITEMS = [
  { sample: '──', label: '분할·입고·출하', className: 'text-slate-500' },
  { sample: '──', label: '합치기', className: 'text-violet-500' },
  { sample: '- -', label: '소비', className: 'text-teal-600 dark:text-teal-400' },
  { sample: '···', label: '잔량', className: 'text-teal-600 dark:text-teal-400' },
  { sample: '■', label: '시작점(불량)', className: 'text-red-500' },
  { sample: '■', label: '추적 경로', className: 'text-amber-500' },
  { sample: '■', label: '소진(흐리게)', className: 'text-slate-400 opacity-50' },
] as const

export function GraphLegend() {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
      {ITEMS.map((item) => (
        <li key={item.label} className="flex items-center gap-1">
          <span className={`font-mono font-bold ${item.className}`}>{item.sample}</span>
          {item.label}
        </li>
      ))}
    </ul>
  )
}
