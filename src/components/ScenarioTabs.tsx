import type { ScenarioId } from '../scenarios/types'

type ScenarioTabsProps = {
  tabs: { id: ScenarioId; title: string }[]
  activeId: ScenarioId
  onSelect: (id: ScenarioId) => void
}

export function ScenarioTabs({ tabs, activeId, onSelect }: ScenarioTabsProps) {
  return (
    <nav role="tablist" aria-label="시나리오" className="flex flex-wrap gap-1">
      {tabs.map((tab) => {
        const isActive = tab.id === activeId
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelect(tab.id)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
              isActive
                ? 'bg-sky-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {tab.title}
          </button>
        )
      })}
    </nav>
  )
}
