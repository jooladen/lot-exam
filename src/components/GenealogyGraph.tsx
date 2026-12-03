// Design Ref: §5.4 족보 뷰 — 농장·랏·출하처를 노드로, 입고·분할·합치기·소비·잔량·출하를 간선으로 그린다.
// 하이라이트는 깊이 × TRACE_STEP_DELAY_MS만큼 늦게 켜져서 추적이 "퍼지는" 것처럼 보인다.
import { LOT_STAGE } from '../domain/types'
import type { GenealogyEdge, Highlight, NodeId, SimState } from '../domain/types'
import type { NodePosition } from '../scenarios/types'
import {
  EDGE_COLOR_CLASS,
  EDGE_DASH,
  EDGE_LABEL,
  HIGHLIGHT_ICON,
  HIGHLIGHT_NODE_CLASS,
  TRACE_STEP_DELAY_MS,
} from './statusStyle'

const VIEW_WIDTH = 640
const NODE_WIDTH = 116
const NODE_HEIGHT = 44
const HALF_HEIGHT = NODE_HEIGHT / 2
const BOTTOM_PADDING = 40
const CONSUMED_OPACITY = 0.45

type GraphNode = { id: NodeId; title: string; subtitle: string; shape: 'farm' | 'lot' | 'dest'; dimmed: boolean }

type GenealogyGraphProps = {
  state: SimState
  layout: Record<NodeId, NodePosition>
  highlight: Highlight
}

function collectNodes(state: SimState): GraphNode[] {
  const farms = Object.values(state.farms).map((farm) => ({
    id: farm.id,
    title: `🐔 ${farm.name}`,
    subtitle: `농장코드 ${farm.code}`,
    shape: 'farm' as const,
    dimmed: false,
  }))
  const lots = Object.values(state.lots).map((lot) => ({
    id: lot.id,
    title: lot.id,
    subtitle: lot.stage === LOT_STAGE.CONSUMED ? `${lot.itemName} (소진)` : `${lot.itemName} ${lot.qty}${lot.unit}`,
    shape: 'lot' as const,
    dimmed: lot.stage === LOT_STAGE.CONSUMED,
  }))
  const dests = Object.values(state.destinations).map((dest) => ({
    id: dest.id,
    title: `🚚 ${dest.name}`,
    subtitle: '출하처',
    shape: 'dest' as const,
    dimmed: false,
  }))
  return [...farms, ...lots, ...dests]
}

const delayStyle = (depth: number | undefined) => ({ transitionDelay: `${(depth ?? 0) * TRACE_STEP_DELAY_MS}ms` })

function Edge({ edge, from, to, highlight }: { edge: GenealogyEdge; from: NodePosition; to: NodePosition; highlight: Highlight }) {
  const target = highlight[edge.to]
  const source = highlight[edge.from]
  const isLit = Boolean(source && target)
  const depth = Math.max(source?.depth ?? 0, target?.depth ?? 0)
  const color = isLit ? 'stroke-amber-500 dark:stroke-amber-400' : EDGE_COLOR_CLASS[edge.type]
  const midX = (from.x + to.x) / 2
  const midY = (from.y + to.y) / 2

  return (
    <g>
      <line
        x1={from.x}
        y1={from.y + HALF_HEIGHT}
        x2={to.x}
        y2={to.y - HALF_HEIGHT - 4}
        strokeWidth={isLit ? 3 : 1.5}
        strokeDasharray={EDGE_DASH[edge.type]}
        markerEnd="url(#arrow)"
        className={`transition-all duration-500 ${color}`}
        style={delayStyle(depth)}
      />
      <text x={midX + 6} y={midY} className="fill-slate-500 text-[10px] dark:fill-slate-400">
        {EDGE_LABEL[edge.type]}
      </text>
    </g>
  )
}

function Node({ node, position, highlight }: { node: GraphNode; position: NodePosition; highlight: Highlight }) {
  const lit = highlight[node.id]
  const base = node.shape === 'lot' ? 'fill-white stroke-slate-400 dark:fill-slate-900 dark:stroke-slate-500' : 'fill-slate-100 stroke-slate-300 dark:fill-slate-800 dark:stroke-slate-600'
  const tone = lit ? HIGHLIGHT_NODE_CLASS[lit.role] : base

  return (
    <g data-node-id={node.id} opacity={node.dimmed && !lit ? CONSUMED_OPACITY : 1}>
      <rect
        x={position.x - NODE_WIDTH / 2}
        y={position.y - HALF_HEIGHT}
        width={NODE_WIDTH}
        height={NODE_HEIGHT}
        rx={node.shape === 'lot' ? 10 : 3}
        strokeWidth={lit ? 3 : 1.5}
        className={`transition-colors duration-500 ${tone}`}
        style={delayStyle(lit?.depth)}
      />
      <text x={position.x} y={position.y - 3} textAnchor="middle" className="fill-slate-900 text-[12px] font-semibold dark:fill-slate-100">
        {node.title}
      </text>
      <text x={position.x} y={position.y + 13} textAnchor="middle" className="fill-slate-500 text-[10px] dark:fill-slate-400">
        {node.subtitle}
      </text>
      {/* 접근성: 색만으로 구분하지 않도록 역할 아이콘을 노드 왼쪽 위에 함께 표시 */}
      {lit && (
        <text
          x={position.x - NODE_WIDTH / 2 + 2}
          y={position.y - HALF_HEIGHT - 3}
          className="fill-slate-700 text-[11px] font-bold dark:fill-slate-200"
          aria-label={HIGHLIGHT_ICON[lit.role].label}
        >
          {HIGHLIGHT_ICON[lit.role].icon}
        </text>
      )}
    </g>
  )
}

export function GenealogyGraph({ state, layout, highlight }: GenealogyGraphProps) {
  const nodes = collectNodes(state).filter((node) => layout[node.id])
  const edges = state.edges.filter((edge) => layout[edge.from] && layout[edge.to])
  const maxY = Math.max(0, ...nodes.map((node) => layout[node.id].y))
  const viewHeight = maxY + HALF_HEIGHT + BOTTOM_PADDING

  if (nodes.length === 0) {
    return <p className="text-sm text-slate-400 dark:text-slate-500">아직 기록된 랏이 없습니다.</p>
  }

  // 좁은 화면에서는 글자가 읽히도록 최소 너비를 두고, 패널 안에서만 가로 스크롤한다
  return (
    <div className="overflow-x-auto">
    <svg viewBox={`0 0 ${VIEW_WIDTH} ${viewHeight}`} className="h-auto w-full min-w-[540px]" role="img" aria-label="랏 계보 그래프">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" className="fill-slate-400" />
        </marker>
      </defs>
      {edges.map((edge) => (
        <Edge key={`${edge.from}-${edge.to}-${edge.type}`} edge={edge} from={layout[edge.from]} to={layout[edge.to]} highlight={highlight} />
      ))}
      {nodes.map((node) => (
        <Node key={node.id} node={node} position={layout[node.id]} highlight={highlight} />
      ))}
    </svg>
    </div>
  )
}
