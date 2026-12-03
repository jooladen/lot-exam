// Design Ref: §5.4 리콜 범위 — 품목별 합계, 영향 랏, 출하처, 원인 후보 농장
import { RECALL_PRECISION } from '../domain/types'
import type { Lot, RecallScope, SimState } from '../domain/types'

type RecallSummaryProps = { scope: RecallScope; state: SimState }

/** v2: 낱개로 특정했으면 그 랏의 대상 알 수, 아니면 랏 전체 수량 */
function affectedQtyOf(scope: RecallScope, lot: Lot): number {
  const detail = scope.unitDetail.find((d) => d.lotId === lot.id)
  return detail ? detail.serials.length : lot.qty
}

/** v2: 리콜 범위를 묶음으로 잡았는지, 낱개로 특정했는지 설명 */
function precisionText(scope: RecallScope): string {
  if (scope.precision === RECALL_PRECISION.UNIT) return '🔢 낱개로 특정 — 문제 알만 골라 회수'
  if (scope.fallback) return '📦 묶음 전체 — 원인은 일부 알이지만 낱개 번호가 없어 어느 알인지 모름'
  return '📦 묶음 전체 — 원인이 묶음(농장) 단위'
}

export function RecallSummary({ scope, state }: RecallSummaryProps) {
  const totals = Object.entries(scope.totalByItem).map(([item, total]) => `${item} ${total.qty}${total.unit}`)
  const farms = scope.farmIds.map((id) => state.farms[id]?.name ?? id)
  const destinations = scope.destinationIds.map((id) => state.destinations[id]?.name ?? id)

  return (
    <section
      aria-label="리콜 범위"
      className="rounded-lg border-2 border-amber-400 bg-amber-50 p-3 text-sm dark:border-amber-500 dark:bg-amber-500/10"
    >
      <h3 className="mb-2 font-bold text-amber-900 dark:text-amber-200">🚨 리콜 범위</h3>
      <p className="mb-2 text-lg font-bold" data-testid="recall-total">
        {totals.join(' + ')} · 출하처 {destinations.length}곳
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        <dt className="text-slate-500 dark:text-slate-400">정밀도</dt>
        <dd data-testid="recall-precision">{precisionText(scope)}</dd>
        {scope.unitDetail.length > 0 && (
          <>
            <dt className="text-slate-500 dark:text-slate-400">대상 알</dt>
            <dd className="font-mono text-xs leading-5">
              {scope.unitDetail.map((d) => `${d.lotId}: ${d.serials.join(', ')}`).join(' / ')}
            </dd>
          </>
        )}
        <dt className="text-slate-500 dark:text-slate-400">원인 후보 농장</dt>
        <dd>{farms.join(', ')}</dd>
        <dt className="text-slate-500 dark:text-slate-400">영향 랏</dt>
        <dd className="font-mono text-xs leading-5">
          {scope.affectedLots.map((lot) => `${lot.id}(${affectedQtyOf(scope, lot)}${lot.unit})`).join(', ')}
        </dd>
        <dt className="text-slate-500 dark:text-slate-400">출하처</dt>
        <dd>{destinations.length > 0 ? destinations.join(', ') : '없음 (모두 창고)'}</dd>
      </dl>
    </section>
  )
}
