// Design Ref: §5.1 — 헤더(탭·테마) + 스텝 컨트롤 + 2×2 패널 (현장 / 족보 / 해설 / 로그·리콜)
import type { ReactNode } from 'react'
import { ContainerCompare } from './components/ContainerCompare'
import { ControlBar } from './components/ControlBar'
import { EventLog } from './components/EventLog'
import { ExplainPanel } from './components/ExplainPanel'
import { FloorView } from './components/FloorView'
import { GenealogyGraph } from './components/GenealogyGraph'
import { GraphLegend } from './components/GraphLegend'
import { LearningPanels } from './components/LearningPanels'
import { RecallSummary } from './components/RecallSummary'
import { ScenarioTabs } from './components/ScenarioTabs'
import { ThemeToggle } from './components/ThemeToggle'
import { useSimulator } from './state/useSimulator'

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="mb-3 font-semibold">{title}</h2>
      {children}
    </section>
  )
}

export default function App() {
  const sim = useSimulator()

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <h1 className="text-lg font-bold">🥚 계란 랏 시뮬레이터</h1>
        <ScenarioTabs tabs={sim.tabs} activeId={sim.scenario.id} onSelect={sim.selectScenario} />
        <ThemeToggle />
      </header>

      <ControlBar sim={sim} />

      {sim.error && (
        <p role="alert" className="mx-4 mt-4 rounded-lg bg-red-100 p-3 text-sm text-red-800 dark:bg-red-500/20 dark:text-red-200">
          시나리오 오류: {sim.error}
        </p>
      )}

      <main className="grid gap-4 p-4 lg:grid-cols-2">
        <Panel title="🏭 현장 뷰">
          <FloorView
            state={sim.state}
            highlight={sim.highlight}
            pendingDefectLotId={sim.pendingDefectLotId}
            pendingDefectSlots={sim.pendingDefectSlots}
            unitDetail={sim.recall?.unitDetail ?? []}
            onEggClick={sim.clickEgg}
          />
        </Panel>
        <Panel title="🌳 족보 뷰 (Lot Genealogy)">
          <GenealogyGraph state={sim.state} layout={sim.scenario.layout} highlight={sim.highlight} />
          <GraphLegend />
        </Panel>
        <Panel title="📖 해설">
          <ExplainPanel
            step={sim.step}
            pendingDefectLotId={sim.pendingDefectLotId}
            chosenDisposition={sim.chosenDisposition}
            onChooseDisposition={sim.chooseDisposition}
          />
        </Panel>
        <Panel title="📜 이벤트 로그">
          <div className="flex flex-col gap-3">
            {sim.recall && sim.containerTrace && (
              <ContainerCompare trace={sim.containerTrace} recall={sim.recall} state={sim.state} />
            )}
            {sim.recall && <RecallSummary scope={sim.recall} state={sim.state} />}
            <EventLog entries={sim.eventLog} />
          </div>
        </Panel>
      </main>
      <LearningPanels />
    </div>
  )
}
