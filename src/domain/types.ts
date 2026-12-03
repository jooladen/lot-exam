// Design Ref: §3.1 — 랏 상태를 진행 축(stage)과 품질 축(quality)으로 분리한다.
// "출하됐지만 Hold" 같은 실제 상황을 표현하기 위해서다.
// 이 파일과 domain/ 폴더 전체는 React를 포함한 외부 모듈을 import하지 않는다.

export const LOT_STAGE = {
  IN_STOCK: 'IN_STOCK',
  SHIPPED: 'SHIPPED',
  CONSUMED: 'CONSUMED',
} as const
export type LotStage = (typeof LOT_STAGE)[keyof typeof LOT_STAGE]

export const LOT_QUALITY = {
  OK: 'OK',
  HOLD: 'HOLD',
  SCRAPPED: 'SCRAPPED',
  RELEASED: 'RELEASED',
  RETURNED: 'RETURNED',
} as const
export type LotQuality = (typeof LOT_QUALITY)[keyof typeof LOT_QUALITY]

export const LOT_KIND = {
  RAW: 'RAW',
  CHILD: 'CHILD',
  MERGED: 'MERGED',
  PRODUCT: 'PRODUCT',
  REMAINDER: 'REMAINDER',
} as const
export type LotKind = (typeof LOT_KIND)[keyof typeof LOT_KIND]

export const EDGE_TYPE = {
  RECEIVE: 'RECEIVE',
  SPLIT: 'SPLIT',
  MERGE: 'MERGE',
  CONSUME: 'CONSUME',
  REMAINDER: 'REMAINDER',
  SHIP: 'SHIP',
} as const
export type EdgeType = (typeof EDGE_TYPE)[keyof typeof EDGE_TYPE]

// 실무 MRB(Material Review Board) 판정 용어
export const DISPOSITION = {
  SCRAP: 'SCRAP',
  REWORK: 'REWORK',
  RETURN_TO_VENDOR: 'RETURN_TO_VENDOR',
} as const
export type Disposition = (typeof DISPOSITION)[keyof typeof DISPOSITION]

export const REMAINDER_POLICY = {
  KEEP_ID: 'KEEP_ID',
  NEW_ID: 'NEW_ID',
} as const
export type RemainderPolicy = (typeof REMAINDER_POLICY)[keyof typeof REMAINDER_POLICY]

export const EVENT_TYPE = {
  RECEIVE: 'RECEIVE',
  SPLIT: 'SPLIT',
  MERGE: 'MERGE',
  CONSUME: 'CONSUME',
  SHIP: 'SHIP',
  DEFECT_FOUND: 'DEFECT_FOUND',
  HOLD: 'HOLD',
  DISPOSITION: 'DISPOSITION',
  LOAD_CONTAINER: 'LOAD_CONTAINER',
} as const

// v2 Design Ref: §3.1 — 카드 D 번호 방식과 원인
export const TRACKING = {
  LOT: 'LOT',
  SERIAL: 'SERIAL',
} as const
export type Tracking = (typeof TRACKING)[keyof typeof TRACKING]

export const CAUSE = {
  FARM_FEED: 'FARM_FEED',
  WASHER_FAULT: 'WASHER_FAULT',
} as const
export type Cause = (typeof CAUSE)[keyof typeof CAUSE]

export const RECALL_PRECISION = {
  LOT: 'LOT',
  UNIT: 'UNIT',
} as const
export type RecallPrecision = (typeof RECALL_PRECISION)[keyof typeof RECALL_PRECISION]

export const HIGHLIGHT_ROLE = {
  DEFECT: 'DEFECT',
  BACKWARD: 'BACKWARD',
  FORWARD: 'FORWARD',
} as const
export type HighlightRole = (typeof HIGHLIGHT_ROLE)[keyof typeof HIGHLIGHT_ROLE]

export const EGG_ITEM = { itemName: '계란', unit: '개' } as const

export type NodeId = string

export type Farm = { id: NodeId; name: string; code: string }
export type Destination = { id: NodeId; name: string }

export type Lot = {
  id: NodeId
  kind: LotKind
  itemName: string
  unit: string
  qty: number
  stage: LotStage
  quality: LotQuality
  locationId: NodeId | null
  /** v2: 담긴 판(용기). 위치 속성일 뿐 계보에는 영향이 없다 */
  containerId: NodeId | null
  /** v2: 껍데기 번호(난각 표시). 같은 랏의 모든 알이 같은 값 → 묶음 표시 */
  shellCode: string | null
  /** v2: 낱개 번호(시리얼). 비어 있으면 낱개 추적을 하지 않는 것 */
  units: string[]
}

export type GenealogyEdge = { from: NodeId; to: NodeId; type: EdgeType; qty: number }
export type Defect = { lotId: NodeId; slot: number }

export type SimState = {
  farms: Record<NodeId, Farm>
  destinations: Record<NodeId, Destination>
  lots: Record<NodeId, Lot>
  edges: GenealogyEdge[]
  defects: Defect[]
  /** v2: 판(용기)에 어떤 랏이 담겼었는지 이력. 계보 간선과 별개다 */
  containerLog: { containerId: NodeId; lotId: NodeId }[]
}

export type LotQty = { lotId: NodeId; qty: number }

export type ReceiveEvent = {
  type: typeof EVENT_TYPE.RECEIVE
  farm: Farm
  lotId: NodeId
  qty: number
  shellCode?: string
  /** 있으면 길이가 qty와 같아야 한다 */
  serials?: string[]
}
export type SplitEvent = { type: typeof EVENT_TYPE.SPLIT; fromLotId: NodeId; parts: LotQty[] }
export type MergeEvent = { type: typeof EVENT_TYPE.MERGE; fromLotIds: NodeId[]; toLotId: NodeId }
export type ConsumeEvent = {
  type: typeof EVENT_TYPE.CONSUME
  inputs: LotQty[]
  product: { lotId: NodeId; qty: number; itemName: string; unit: string }
  remainderPolicy: RemainderPolicy
}
export type ShipEvent = { type: typeof EVENT_TYPE.SHIP; lotId: NodeId; destination: Destination }
export type DefectFoundEvent = { type: typeof EVENT_TYPE.DEFECT_FOUND; lotId: NodeId; slot: number }
export type HoldEvent = { type: typeof EVENT_TYPE.HOLD; lotIds: NodeId[] }
export type DispositionEvent = {
  type: typeof EVENT_TYPE.DISPOSITION
  lotIds: NodeId[]
  decision: Disposition
}

export type LoadContainerEvent = { type: typeof EVENT_TYPE.LOAD_CONTAINER; lotId: NodeId; containerId: NodeId }

export type LotEvent =
  | ReceiveEvent
  | SplitEvent
  | MergeEvent
  | ConsumeEvent
  | ShipEvent
  | DefectFoundEvent
  | HoldEvent
  | DispositionEvent
  | LoadContainerEvent

export type TraceNode = { id: NodeId; depth: number }
export type TraceResult = { nodes: TraceNode[]; farmIds: NodeId[]; destinationIds: NodeId[] }

export type RecallScope = {
  rootLotIds: NodeId[]
  affectedLots: Lot[]
  farmIds: NodeId[]
  destinationIds: NodeId[]
  totalByItem: Record<string, { qty: number; unit: string }>
  /** v2: 묶음(랏)으로 잡았나, 낱개로 특정했나 */
  precision: RecallPrecision
  /** v2: 낱개로 특정했을 때 랏별 대상 번호 */
  unitDetail: { lotId: NodeId; serials: string[] }[]
  /** v2: 낱개 원인이지만 번호를 추적하지 않아 묶음 전체로 대체했는지 */
  fallback: boolean
}

/** v2: 리콜 원인. LOT_ROOT = 원인이 원자재(농장) 단위, UNITS = 특정 알들에만 있음 */
export type RecallCause = { kind: 'LOT_ROOT' } | { kind: 'UNITS'; serials: string[] }

export type Focus = {
  kind: 'BACKWARD' | 'FORWARD' | 'RECALL'
  fromId: NodeId
  cause?: RecallCause
}

export type ContainerTraceResult = { containerIds: NodeId[]; lotIds: NodeId[] }

export type Highlight = Record<NodeId, { role: HighlightRole; depth: number }>

export const DOMAIN_ERROR_CODE = {
  LOT_NOT_FOUND: 'LOT_NOT_FOUND',
  INVALID_QTY: 'INVALID_QTY',
  LOT_NOT_USABLE: 'LOT_NOT_USABLE',
  DUPLICATE_ID: 'DUPLICATE_ID',
  CONTAINER_OCCUPIED: 'CONTAINER_OCCUPIED',
} as const
export type DomainErrorCode = (typeof DOMAIN_ERROR_CODE)[keyof typeof DOMAIN_ERROR_CODE]

export class DomainError extends Error {
  readonly code: DomainErrorCode

  constructor(code: DomainErrorCode, message: string) {
    super(message)
    this.name = 'DomainError'
    this.code = code
  }
}
