// v2 Design Ref: §5.2 — 카드 G: "판 번호로 추적"(오답) vs "랏 번호로 추적"(정답)을 나란히 보여준다
import { LOT_STAGE } from '../domain/types'
import type { ContainerTraceResult, RecallScope, SimState } from '../domain/types'

type ContainerCompareProps = { trace: ContainerTraceResult; recall: RecallScope; state: SimState }

export function ContainerCompare({ trace, recall, state }: ContainerCompareProps) {
  const wrongLots = trace.lotIds.map((id) => state.lots[id]).filter((lot) => lot && lot.stage !== LOT_STAGE.CONSUMED)
  const wrongEggs = wrongLots.reduce((sum, lot) => sum + lot.qty, 0)
  const wrongPlaces = wrongLots.map((lot) => (lot.locationId ? state.destinations[lot.locationId]?.name : '창고'))
  const rightEggs = recall.totalByItem['계란']?.qty ?? 0

  return (
    <section aria-label="판 번호 추적과 랏 번호 추적 비교" className="grid gap-2 text-sm sm:grid-cols-2">
      <div className="rounded-lg border-2 border-red-400 bg-red-50 p-3 dark:border-red-500 dark:bg-red-500/10">
        <h3 className="mb-1 font-bold text-red-800 dark:text-red-300">❌ 판 번호로 추적하면</h3>
        <p data-testid="container-wrong">
          🧺 {trace.containerIds.join(', ')}을(를) 거친 랏: <b>{trace.lotIds.join(', ')}</b>
        </p>
        <p>
          → 계란 {wrongEggs}개 회수 ({wrongPlaces.join(', ')}). 문제없는 다른 날 계란까지 섞임
        </p>
      </div>
      <div className="rounded-lg border-2 border-emerald-400 bg-emerald-50 p-3 dark:border-emerald-500 dark:bg-emerald-500/10">
        <h3 className="mb-1 font-bold text-emerald-800 dark:text-emerald-300">✅ 랏 번호로 추적하면</h3>
        <p data-testid="container-right">
          <b>{recall.affectedLots.map((lot) => lot.id).join(', ')}</b>만
        </p>
        <p>→ 계란 {rightEggs}개 회수. 판을 몇 번 바꿔 담았든 정확함</p>
      </div>
    </section>
  )
}
