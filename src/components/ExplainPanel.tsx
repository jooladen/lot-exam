// Design Ref: §5.4 해설 — 스텝 해설 + 근거 배지 + (판정 스텝에서) 판정 버튼
import { DISPOSITION_LABEL } from '../domain/describe'
import { DISPOSITION } from '../domain/types'
import type { Disposition, NodeId } from '../domain/types'
import { INTERACTION_TYPE } from '../scenarios/types'
import type { Step } from '../scenarios/types'
import { Badge } from './Badge'

const DISPOSITION_OPTIONS: Disposition[] = [DISPOSITION.SCRAP, DISPOSITION.REWORK, DISPOSITION.RETURN_TO_VENDOR]

type ExplainPanelProps = {
  step: Step
  pendingDefectLotId: NodeId | null
  chosenDisposition: Disposition | null
  onChooseDisposition: (decision: Disposition) => void
}

export function ExplainPanel({ step, pendingDefectLotId, chosenDisposition, onChooseDisposition }: ExplainPanelProps) {
  const isDispositionStep = step.interaction?.type === INTERACTION_TYPE.CHOOSE_DISPOSITION

  return (
    <div className="flex flex-col gap-3">
      <p className="leading-relaxed">{step.explain.text}</p>
      <div className="flex flex-wrap gap-2">
        {step.explain.badges.map((badge) => (
          <Badge key={`${badge.kind}-${badge.label}`} badge={badge} />
        ))}
      </div>
      {pendingDefectLotId && (
        <p className="rounded-lg bg-red-50 p-2 text-sm font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-300">
          👉 현장 뷰에서 {pendingDefectLotId}의 계란 하나를 클릭하세요.
        </p>
      )}
      {isDispositionStep && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="판정 선택">
          {DISPOSITION_OPTIONS.map((decision) => {
            const isChosen = chosenDisposition === decision
            return (
              <button
                key={decision}
                type="button"
                disabled={chosenDisposition !== null}
                onClick={() => onChooseDisposition(decision)}
                className={`rounded-lg border px-3 py-1.5 text-sm font-medium disabled:cursor-not-allowed ${
                  isChosen
                    ? 'border-sky-500 bg-sky-600 text-white'
                    : 'border-slate-300 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-600 dark:hover:bg-slate-800'
                }`}
              >
                {DISPOSITION_LABEL[decision]}
                <span className="ml-1 font-mono text-[10px] opacity-70">{decision}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
