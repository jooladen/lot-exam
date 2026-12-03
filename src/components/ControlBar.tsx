// 💡 핵심 한 줄 + 시나리오 요약 + 스텝 이동 + 카드별 토글 (C: 잔량 정책, D: 번호 방식·원인)
import { REMAINDER_POLICY_LABEL } from '../domain/describe'
import { CAUSE, REMAINDER_POLICY, TRACKING } from '../domain/types'
import type { Cause, RemainderPolicy, Tracking } from '../domain/types'
import { SCENARIO_ID } from '../scenarios/types'
import type { Simulator } from '../state/useSimulator'
import { OptionToggle } from './OptionToggle'
import { StepControls } from './StepControls'

const REMAINDER_OPTIONS: { value: RemainderPolicy; label: string }[] = [
  { value: REMAINDER_POLICY.KEEP_ID, label: REMAINDER_POLICY_LABEL[REMAINDER_POLICY.KEEP_ID] },
  { value: REMAINDER_POLICY.NEW_ID, label: REMAINDER_POLICY_LABEL[REMAINDER_POLICY.NEW_ID] },
]
const TRACKING_OPTIONS: { value: Tracking; label: string }[] = [
  { value: TRACKING.LOT, label: '묶음 번호 (껍데기 숫자만)' },
  { value: TRACKING.SERIAL, label: '낱개 번호 (알마다)' },
]
const CAUSE_OPTIONS: { value: Cause; label: string }[] = [
  { value: CAUSE.FARM_FEED, label: '농장 사료 문제' },
  { value: CAUSE.WASHER_FAULT, label: '세척기 20분 고장' },
]

function CardToggles({ sim }: { sim: Simulator }) {
  if (sim.scenario.id === SCENARIO_ID.REMAINDER) {
    return (
      <OptionToggle
        label="잔량 정책"
        options={REMAINDER_OPTIONS}
        value={sim.options.remainderPolicy}
        onChange={(value) => sim.setOption('remainderPolicy', value)}
      />
    )
  }
  if (sim.scenario.id !== SCENARIO_ID.SERIAL) return null
  return (
    <>
      <OptionToggle
        label="번호 방식"
        options={TRACKING_OPTIONS}
        value={sim.options.tracking}
        onChange={(value) => sim.setOption('tracking', value)}
      />
      <OptionToggle
        label="원인"
        options={CAUSE_OPTIONS}
        value={sim.options.cause}
        onChange={(value) => sim.setOption('cause', value)}
      />
    </>
  )
}

export function ControlBar({ sim }: { sim: Simulator }) {
  return (
    <div className="flex flex-col gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
      <p
        data-testid="takeaway"
        className="rounded-lg border-l-4 border-sky-500 bg-sky-50 px-3 py-2 font-semibold text-sky-900 dark:bg-sky-500/10 dark:text-sky-200"
      >
        💡 이 카드에서 배우는 것: {sim.scenario.takeaway}
      </p>
      <p className="text-sm text-slate-600 dark:text-slate-400">{sim.scenario.summary}</p>
      <div className="flex flex-wrap items-center gap-3">
        <StepControls
          stepIndex={sim.stepIndex}
          stepCount={sim.stepCount}
          title={sim.step.title}
          canPrev={sim.canPrev}
          canNext={sim.canNext}
          isInteractionPending={sim.isInteractionPending}
          onPrev={sim.prev}
          onNext={sim.next}
          onReset={sim.reset}
        />
        <CardToggles sim={sim} />
      </div>
    </div>
  )
}
