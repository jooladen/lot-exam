// 📘 ISO 공통 / 📐 ISA-95 / 🏢 회사 정책 배지. 마우스를 올리거나 키보드로 포커스하면 근거가 나온다.
import type { Badge as BadgeData } from '../scenarios/types'
import { BADGE_KIND_LABEL, BADGE_STYLE } from './statusStyle'

export function Badge({ badge }: { badge: BadgeData }) {
  const style = BADGE_STYLE[badge.kind]

  return (
    <span className="group relative inline-block">
      <span
        tabIndex={0}
        className={`inline-flex cursor-help items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${style.className}`}
      >
        {style.icon} {BADGE_KIND_LABEL[badge.kind]} · {badge.label}
      </span>
      <span
        role="tooltip"
        className="invisible absolute left-0 top-full z-20 mt-1 w-72 max-w-[80vw] rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700 opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
      >
        {badge.ref}
      </span>
    </span>
  )
}
