import type { EventLogEntry } from '../state/useSimulator'

export function EventLog({ entries }: { entries: EventLogEntry[] }) {
  if (entries.length === 0) {
    return <p className="text-sm text-slate-400 dark:text-slate-500">아직 기록이 없습니다.</p>
  }

  return (
    <ol className="flex flex-col gap-1 text-sm">
      {entries.map((entry, index) => (
        <li
          key={`${index}-${entry.text}`}
          className={`rounded px-2 py-1 ${
            entry.isNew
              ? 'bg-sky-50 font-semibold text-sky-900 dark:bg-sky-500/10 dark:text-sky-200'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <span className="mr-2 font-mono text-xs opacity-60">{index + 1}.</span>
          {entry.text}
        </li>
      ))}
    </ol>
  )
}
