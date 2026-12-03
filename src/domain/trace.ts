// Design Ref: §3.3 — 농장·랏·출하처를 모두 노드로 보고, 역추적과 정추적을 같은 그래프의 양방향 BFS로 계산한다.
// Merge가 있으면 부모가 여럿이 되므로 계보는 트리가 아니라 DAG다.
import { getLot } from './guards'
import { HIGHLIGHT_ROLE, LOT_KIND, LOT_STAGE, RECALL_PRECISION } from './types'
import type {
  ContainerTraceResult,
  Focus,
  Highlight,
  NodeId,
  RecallScope,
  SimState,
  TraceNode,
  TraceResult,
} from './types'

type Direction = 'BACKWARD' | 'FORWARD'

function neighbors(state: SimState, id: NodeId, direction: Direction): NodeId[] {
  if (direction === 'BACKWARD') return state.edges.filter((e) => e.to === id).map((e) => e.from)
  return state.edges.filter((e) => e.from === id).map((e) => e.to)
}

// 시작 노드는 결과에서 제외한다. depth는 시작점에서 몇 걸음 떨어졌는지(애니메이션 순서)다.
function bfs(state: SimState, startId: NodeId, direction: Direction): TraceNode[] {
  const visited = new Set<NodeId>([startId])
  const result: TraceNode[] = []
  let frontier: NodeId[] = [startId]
  let depth = 0
  while (frontier.length > 0) {
    depth += 1
    const next: NodeId[] = []
    for (const id of frontier) {
      for (const neighbor of neighbors(state, id, direction)) {
        if (visited.has(neighbor)) continue
        visited.add(neighbor)
        result.push({ id: neighbor, depth })
        next.push(neighbor)
      }
    }
    frontier = next
  }
  return result
}

function toTraceResult(state: SimState, nodes: TraceNode[]): TraceResult {
  return {
    nodes,
    farmIds: nodes.filter((n) => state.farms[n.id]).map((n) => n.id),
    destinationIds: nodes.filter((n) => state.destinations[n.id]).map((n) => n.id),
  }
}

/** 한 단계 뒤(One step back)를 반복: 이 노드가 어디서 왔는가 */
export function traceBackward(state: SimState, nodeId: NodeId): TraceResult {
  return toTraceResult(state, bfs(state, nodeId, 'BACKWARD'))
}

/** 한 단계 앞(One step forward)을 반복: 이 노드가 어디로 갔는가 */
export function traceForward(state: SimState, nodeId: NodeId): TraceResult {
  return toTraceResult(state, bfs(state, nodeId, 'FORWARD'))
}

export function findRootLotIds(state: SimState, lotId: NodeId): NodeId[] {
  const candidates = [lotId, ...traceBackward(state, lotId).nodes.map((n) => n.id)]
  return candidates.filter((id) => state.lots[id]?.kind === LOT_KIND.RAW)
}

export function unique<T>(items: T[]): T[] {
  return [...new Set(items)]
}

/**
 * v2: "판 번호로 추적하면" 나오는 결과 — 이 랏이 거친 판들을 찾고, 그 판들을 거친 모든 랏을 모은다.
 * 판은 재사용되므로 이 결과에는 무관한 랏이 섞인다. 카드 G에서 오답 예시로 쓴다.
 */
export function traceByContainer(state: SimState, lotId: NodeId): ContainerTraceResult {
  getLot(state, lotId)
  const containerIds = unique(state.containerLog.filter((e) => e.lotId === lotId).map((e) => e.containerId))
  const lotIds = unique(state.containerLog.filter((e) => containerIds.includes(e.containerId)).map((e) => e.lotId))
  return { containerIds, lotIds }
}

// Plan SC: 형제 랏이 리콜 범위에 들어간다 / Merge 시 농장 2곳이 모두 나온다
// 리콜 깊이는 회사 정책이다. MVP는 보수적 정책(RAW 루트까지 올라간 뒤 전부 내려감)만 구현한다.
export function computeRecallScope(state: SimState, lotId: NodeId): RecallScope {
  getLot(state, lotId)
  const rootLotIds = findRootLotIds(state, lotId)
  const reachedIds = unique([
    ...rootLotIds,
    ...rootLotIds.flatMap((root) => traceForward(state, root).nodes.map((n) => n.id)),
  ])
  const affectedLots = reachedIds
    .map((id) => state.lots[id])
    .filter((lot) => lot !== undefined && lot.stage !== LOT_STAGE.CONSUMED)

  return {
    rootLotIds,
    affectedLots,
    farmIds: unique(rootLotIds.flatMap((root) => traceBackward(state, root).farmIds)),
    destinationIds: reachedIds.filter((id) => state.destinations[id]),
    totalByItem: sumByItem(affectedLots.map((lot) => ({ lot, qty: lot.qty }))),
    precision: RECALL_PRECISION.LOT,
    unitDetail: [],
    fallback: false,
  }
}

export function sumByItem(entries: { lot: { itemName: string; unit: string }; qty: number }[]): RecallScope['totalByItem'] {
  const totalByItem: RecallScope['totalByItem'] = {}
  for (const { lot, qty } of entries) {
    const current = totalByItem[lot.itemName]
    totalByItem[lot.itemName] = { qty: (current?.qty ?? 0) + qty, unit: lot.unit }
  }
  return totalByItem
}

// Design Ref: §5.4 족보 뷰 하이라이트 — RECALL은 먼저 위로(BACKWARD) 퍼지고, 이어서 루트에서 아래로(FORWARD) 퍼진다.
export function computeHighlight(state: SimState, focus: Focus): Highlight {
  const highlight: Highlight = { [focus.fromId]: { role: HIGHLIGHT_ROLE.DEFECT, depth: 0 } }
  const markAll = (nodes: TraceNode[], role: Highlight[string]['role'], offset: number) => {
    for (const node of nodes) {
      if (highlight[node.id]) continue
      highlight[node.id] = { role, depth: node.depth + offset }
    }
  }

  if (focus.kind === 'FORWARD') {
    markAll(traceForward(state, focus.fromId).nodes, HIGHLIGHT_ROLE.FORWARD, 0)
    return highlight
  }

  const backward = traceBackward(state, focus.fromId).nodes
  markAll(backward, HIGHLIGHT_ROLE.BACKWARD, 0)
  if (focus.kind === 'BACKWARD') return highlight

  const maxBackwardDepth = Math.max(0, ...backward.map((n) => n.depth))
  for (const root of findRootLotIds(state, focus.fromId)) {
    markAll(traceForward(state, root).nodes, HIGHLIGHT_ROLE.FORWARD, maxBackwardDepth)
  }
  return highlight
}
