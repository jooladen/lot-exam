// v2 Plan FR-21·22 — 하단 학습 패널: 📚 용어 사전, 🏭 업종별로 보면? (기본 접힘)
import { GLOSSARY } from '../content/glossary'
import { INDUSTRIES, INDUSTRY_COLUMNS } from '../content/industries'

const detailsClass =
  'rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900 [&_summary]:cursor-pointer [&_summary]:font-semibold'

function GlossaryPanel() {
  return (
    <details className={detailsClass}>
      <summary>📚 용어 사전 ({GLOSSARY.length}개) — 모르는 단어가 나오면 여기서</summary>
      <dl className="mt-3 grid gap-3 md:grid-cols-2">
        {GLOSSARY.map((item) => (
          <div key={item.term} className="rounded-lg bg-white p-3 text-sm dark:bg-slate-950">
            <dt className="mb-1 font-bold">{item.term}</dt>
            <dd>🟢 {item.easy}</dd>
            <dd className="text-slate-600 dark:text-slate-400">🔵 {item.dev}</dd>
            <dd className="mt-1 text-xs text-sky-700 dark:text-sky-300">관련 카드: {item.cards.join(', ')}</dd>
          </div>
        ))}
      </dl>
    </details>
  )
}

function IndustryTable() {
  return (
    <details className={detailsClass}>
      <summary>🏭 업종별로 보면? — 같은 랏 개념, 다른 규칙</summary>
      <p className="mt-2 text-xs text-orange-700 dark:text-orange-300">
        ⚠️ 일반적인 경향이며 회사마다 다릅니다. 특정 회사의 규칙이 아닙니다.
      </p>
      <div className="mt-2 overflow-x-auto">
        <table className="min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-300 dark:border-slate-700">
              {INDUSTRY_COLUMNS.map((col) => (
                <th key={col.key} className="px-2 py-1.5 font-semibold">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {INDUSTRIES.map((row) => (
              <tr key={row.industry} className="border-b border-slate-200 align-top dark:border-slate-800">
                {INDUSTRY_COLUMNS.map((col) => (
                  <td key={col.key} className={`px-2 py-1.5 ${col.key === 'industry' ? 'font-semibold whitespace-nowrap' : ''}`}>
                    {row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

export function LearningPanels() {
  return (
    <section aria-label="학습 자료" className="flex flex-col gap-4 px-4 pb-6">
      <GlossaryPanel />
      <IndustryTable />
    </section>
  )
}
