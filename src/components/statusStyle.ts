// Design Ref: §8.2 Conventions — 상태별 색·아이콘·라벨은 이 파일 한 곳에서만 정한다.
// 접근성: 색만으로 구분하지 않도록 아이콘과 텍스트를 함께 쓴다.
import { EDGE_TYPE, HIGHLIGHT_ROLE, LOT_QUALITY } from '../domain/types'
import type { EdgeType, HighlightRole, LotQuality } from '../domain/types'
import { BADGE_KIND } from '../scenarios/types'
import type { BadgeKind } from '../scenarios/types'

export const QUALITY_STYLE: Record<LotQuality, { icon: string; label: string; className: string } | null> = {
  [LOT_QUALITY.OK]: null,
  [LOT_QUALITY.HOLD]: {
    icon: '⏸',
    label: 'HOLD',
    className: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  },
  [LOT_QUALITY.SCRAPPED]: {
    icon: '✕',
    label: '폐기',
    className: 'bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300',
  },
  [LOT_QUALITY.RELEASED]: {
    icon: '✓',
    label: '선별 후 출고',
    className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  [LOT_QUALITY.RETURNED]: {
    icon: '↩',
    label: '반품',
    className: 'bg-slate-200 text-slate-700 dark:bg-slate-600/40 dark:text-slate-200',
  },
}

export const LOT_CARD_BORDER: Record<LotQuality, string> = {
  [LOT_QUALITY.OK]: 'border-slate-200 dark:border-slate-700',
  [LOT_QUALITY.HOLD]: 'border-amber-400 dark:border-amber-500',
  [LOT_QUALITY.SCRAPPED]: 'border-red-400 dark:border-red-500',
  [LOT_QUALITY.RELEASED]: 'border-emerald-400 dark:border-emerald-500',
  [LOT_QUALITY.RETURNED]: 'border-slate-400 dark:border-slate-500',
}

export const BADGE_STYLE: Record<BadgeKind, { icon: string; className: string }> = {
  [BADGE_KIND.ISO]: {
    icon: '📘',
    className: 'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-700 dark:bg-sky-500/10 dark:text-sky-300',
  },
  [BADGE_KIND.ISA95]: {
    icon: '📐',
    className: 'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300',
  },
  [BADGE_KIND.LAW]: {
    icon: '⚖️',
    className: 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
  },
  [BADGE_KIND.COMPANY]: {
    icon: '🏢',
    className: 'border-orange-300 bg-orange-50 text-orange-800 dark:border-orange-700 dark:bg-orange-500/10 dark:text-orange-300',
  },
}

export const BADGE_KIND_LABEL: Record<BadgeKind, string> = {
  [BADGE_KIND.ISO]: 'ISO 공통',
  [BADGE_KIND.ISA95]: 'ISA-95',
  [BADGE_KIND.LAW]: '법규',
  [BADGE_KIND.COMPANY]: '회사 정책',
}

export const EDGE_LABEL: Record<EdgeType, string> = {
  [EDGE_TYPE.RECEIVE]: '입고',
  [EDGE_TYPE.SPLIT]: '분할',
  [EDGE_TYPE.MERGE]: '합치기',
  [EDGE_TYPE.CONSUME]: '소비',
  [EDGE_TYPE.REMAINDER]: '잔량',
  [EDGE_TYPE.SHIP]: '출하',
}

/** SVG stroke-dasharray: 분할·합치기 실선, 소비 파선, 잔량 점선 */
export const EDGE_DASH: Record<EdgeType, string | undefined> = {
  [EDGE_TYPE.RECEIVE]: undefined,
  [EDGE_TYPE.SPLIT]: undefined,
  [EDGE_TYPE.MERGE]: undefined,
  [EDGE_TYPE.CONSUME]: '6 4',
  [EDGE_TYPE.REMAINDER]: '2 4',
  [EDGE_TYPE.SHIP]: undefined,
}

export const EDGE_COLOR_CLASS: Record<EdgeType, string> = {
  [EDGE_TYPE.RECEIVE]: 'stroke-slate-400 dark:stroke-slate-500',
  [EDGE_TYPE.SPLIT]: 'stroke-slate-600 dark:stroke-slate-300',
  [EDGE_TYPE.MERGE]: 'stroke-violet-500 dark:stroke-violet-400',
  [EDGE_TYPE.CONSUME]: 'stroke-teal-600 dark:stroke-teal-400',
  [EDGE_TYPE.REMAINDER]: 'stroke-teal-600 dark:stroke-teal-400',
  [EDGE_TYPE.SHIP]: 'stroke-slate-400 dark:stroke-slate-500',
}

export const HIGHLIGHT_NODE_CLASS: Record<HighlightRole, string> = {
  [HIGHLIGHT_ROLE.DEFECT]: 'fill-red-100 stroke-red-500 dark:fill-red-950 dark:stroke-red-400',
  [HIGHLIGHT_ROLE.BACKWARD]: 'fill-amber-100 stroke-amber-500 dark:fill-amber-950 dark:stroke-amber-400',
  [HIGHLIGHT_ROLE.FORWARD]: 'fill-amber-100 stroke-amber-500 dark:fill-amber-950 dark:stroke-amber-400',
}

export const HIGHLIGHT_LABEL: Record<HighlightRole, string> = {
  [HIGHLIGHT_ROLE.DEFECT]: '🔴 시작점',
  [HIGHLIGHT_ROLE.BACKWARD]: '⬆ 역추적',
  [HIGHLIGHT_ROLE.FORWARD]: '⬇ 정추적',
}

/** 족보 노드 위에 붙는 역할 표시 (SVG 텍스트라 이모지 대신 기호 사용) */
export const HIGHLIGHT_ICON: Record<HighlightRole, { icon: string; label: string }> = {
  [HIGHLIGHT_ROLE.DEFECT]: { icon: '● 시작', label: '시작점(불량)' },
  [HIGHLIGHT_ROLE.BACKWARD]: { icon: '▲ 역추적', label: '역추적 경로' },
  [HIGHLIGHT_ROLE.FORWARD]: { icon: '▼ 정추적', label: '정추적 경로' },
}

/** 추적 하이라이트가 깊이마다 퍼지는 간격 */
export const TRACE_STEP_DELAY_MS = 300
