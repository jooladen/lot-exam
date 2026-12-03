// Design Ref: §8.2 — 도메인 단위 테스트 (applyEvent, trace, recall)
import { describe, expect, it } from 'vitest'
import { applyEvent, replay } from './applyEvent'
import { describeEvent } from './describe'
import { computeHighlight, computeRecallScope, traceBackward, traceForward } from './trace'
import {
  DISPOSITION,
  DOMAIN_ERROR_CODE,
  DomainError,
  EVENT_TYPE,
  HIGHLIGHT_ROLE,
  LOT_QUALITY,
  LOT_STAGE,
  REMAINDER_POLICY,
} from './types'
import type { LotEvent, RemainderPolicy } from './types'

const FARM_A = { id: 'FARM-A', name: '햇살농장', code: 'A1234' }
const FARM_B = { id: 'FARM-B', name: '푸른농장', code: 'B5678' }
const HAPPY = { id: 'DEST-HAPPY', name: '행복마트' }
const HANBIT = { id: 'DEST-HANBIT', name: '한빛마트' }
const STAR = { id: 'DEST-STAR', name: '별빛편의점' }

const receive = (farm = FARM_A, lotId = 'LOT-001'): LotEvent => ({ type: EVENT_TYPE.RECEIVE, farm, lotId, qty: 30 })
const split = (from: string): LotEvent => ({
  type: EVENT_TYPE.SPLIT,
  fromLotId: from,
  parts: [
    { lotId: `${from}-A`, qty: 15 },
    { lotId: `${from}-B`, qty: 15 },
  ],
})
const ship = (lotId: string, destination = HAPPY): LotEvent => ({ type: EVENT_TYPE.SHIP, lotId, destination })
const hold = (...lotIds: string[]): LotEvent => ({ type: EVENT_TYPE.HOLD, lotIds })

const BASIC: LotEvent[] = [receive(), split('LOT-001'), ship('LOT-001-B')]

const MERGE: LotEvent[] = [
  receive(FARM_A, 'LOT-001'),
  receive(FARM_B, 'LOT-002'),
  split('LOT-001'),
  split('LOT-002'),
  { type: EVENT_TYPE.MERGE, fromLotIds: ['LOT-001-B', 'LOT-002-A'], toLotId: 'LOT-M01' },
  ship('LOT-001-A', HAPPY),
  ship('LOT-002-B', HANBIT),
]

const consume = (qty: number, productQty: number, policy: RemainderPolicy): LotEvent => ({
  type: EVENT_TYPE.CONSUME,
  inputs: [{ lotId: 'LOT-001-A', qty }],
  product: { lotId: 'PRD-001', qty: productQty, itemName: '계란말이', unit: '줄' },
  remainderPolicy: policy,
})

const CONSUME_ALL: LotEvent[] = [...BASIC, consume(15, 5, REMAINDER_POLICY.KEEP_ID), ship('PRD-001', STAR)]
const remainderEvents = (policy: RemainderPolicy): LotEvent[] => [...BASIC, consume(7, 2, policy)]

function expectDomainError(fn: () => unknown, code: string) {
  try {
    fn()
  } catch (error) {
    expect(error).toBeInstanceOf(DomainError)
    expect((error as DomainError).code).toBe(code)
    return
  }
  throw new Error(`${code} 에러가 발생하지 않았습니다`)
}

describe('applyEvent — 도메인 규칙', () => {
  it('#1 SPLIT 합계가 부모 수량과 다르면 INVALID_QTY', () => {
    const bad: LotEvent = {
      type: EVENT_TYPE.SPLIT,
      fromLotId: 'LOT-001',
      parts: [
        { lotId: 'LOT-001-A', qty: 15 },
        { lotId: 'LOT-001-B', qty: 14 },
      ],
    }
    expectDomainError(() => replay([receive(), bad]), DOMAIN_ERROR_CODE.INVALID_QTY)
  })

  it('#2 Hold된 랏은 출하할 수 없다 (LOT_NOT_USABLE)', () => {
    expectDomainError(() => replay([receive(), hold('LOT-001'), ship('LOT-001')]), DOMAIN_ERROR_CODE.LOT_NOT_USABLE)
  })

  it('#3 같은 ID로 두 번 입고하면 DUPLICATE_ID', () => {
    expectDomainError(() => replay([receive(), receive()]), DOMAIN_ERROR_CODE.DUPLICATE_ID)
  })

  it('#4 SPLIT 후 부모는 CONSUMED가 되고 SPLIT 간선 2개가 생긴다', () => {
    const state = replay([receive(), split('LOT-001')])
    expect(state.lots['LOT-001'].stage).toBe(LOT_STAGE.CONSUMED)
    expect(state.edges.filter((e) => e.type === 'SPLIT')).toHaveLength(2)
  })

  it('#12 REWORK 판정은 RELEASED가 되고 불량 수량만큼 줄어든다', () => {
    const state = replay([
      ...BASIC,
      { type: EVENT_TYPE.DEFECT_FOUND, lotId: 'LOT-001-A', slot: 3 },
      hold('LOT-001-A'),
      { type: EVENT_TYPE.DISPOSITION, lotIds: ['LOT-001-A'], decision: DISPOSITION.REWORK },
    ])
    expect(state.lots['LOT-001-A'].quality).toBe(LOT_QUALITY.RELEASED)
    expect(state.lots['LOT-001-A'].qty).toBe(14)
    expect(state.defects).toHaveLength(0)
  })

  it('존재하지 않는 랏 참조는 LOT_NOT_FOUND', () => {
    expectDomainError(() => replay([ship('LOT-999')]), DOMAIN_ERROR_CODE.LOT_NOT_FOUND)
  })

  it('Hold가 아닌 랏은 판정할 수 없다', () => {
    const event: LotEvent = { type: EVENT_TYPE.DISPOSITION, lotIds: ['LOT-001'], decision: DISPOSITION.SCRAP }
    expectDomainError(() => replay([receive(), event]), DOMAIN_ERROR_CODE.LOT_NOT_USABLE)
  })

  it('출하된 랏도 Hold할 수 있다 (진행 축과 품질 축은 독립)', () => {
    const state = replay([...BASIC, hold('LOT-001-B')])
    expect(state.lots['LOT-001-B'].stage).toBe(LOT_STAGE.SHIPPED)
    expect(state.lots['LOT-001-B'].quality).toBe(LOT_QUALITY.HOLD)
  })

  it('applyEvent는 이전 상태를 변경하지 않는다', () => {
    const before = replay([receive()])
    const snapshot = structuredClone(before)
    applyEvent(before, split('LOT-001'))
    expect(before).toEqual(snapshot)
  })
})

describe('trace — 역추적·정추적', () => {
  it('#5 001-A에서 역추적하면 LOT-001(깊이 1), FARM-A(깊이 2)', () => {
    const result = traceBackward(replay(BASIC), 'LOT-001-A')
    expect(result.nodes).toEqual([
      { id: 'LOT-001', depth: 1 },
      { id: 'FARM-A', depth: 2 },
    ])
    expect(result.farmIds).toEqual(['FARM-A'])
  })

  it('#6 LOT-001에서 정추적하면 001-A, 001-B, 행복마트가 나온다', () => {
    const result = traceForward(replay(BASIC), 'LOT-001')
    expect(result.nodes.map((n) => n.id)).toEqual(expect.arrayContaining(['LOT-001-A', 'LOT-001-B', 'DEST-HAPPY']))
    expect(result.destinationIds).toEqual(['DEST-HAPPY'])
  })

  it('#9 계란말이에서 역추적하면 001-A → 001 → 농장으로 이어진다', () => {
    const ids = traceBackward(replay(CONSUME_ALL), 'PRD-001').nodes.map((n) => n.id)
    expect(ids).toEqual(['LOT-001-A', 'LOT-001', 'FARM-A'])
  })
})

describe('computeRecallScope — 리콜 범위', () => {
  it('#7 기본: 형제 랏까지 계란 30개, 출하처 1곳', () => {
    const scope = computeRecallScope(replay(BASIC), 'LOT-001-A')
    expect(scope.affectedLots.map((l) => l.id).sort()).toEqual(['LOT-001-A', 'LOT-001-B'])
    expect(scope.totalByItem['계란']).toEqual({ qty: 30, unit: '개' })
    expect(scope.destinationIds).toEqual(['DEST-HAPPY'])
  })

  it('#8 Merge: 농장 2곳, 계란 60개, 출하처 2곳', () => {
    const scope = computeRecallScope(replay(MERGE), 'LOT-M01')
    expect(scope.farmIds.sort()).toEqual(['FARM-A', 'FARM-B'])
    expect(scope.affectedLots.map((l) => l.id).sort()).toEqual(['LOT-001-A', 'LOT-002-B', 'LOT-M01'])
    expect(scope.totalByItem['계란'].qty).toBe(60)
    expect(scope.destinationIds.sort()).toEqual(['DEST-HANBIT', 'DEST-HAPPY'])
  })

  it('소비·변환: 계란 15개 + 계란말이 5줄, 출하처 2곳', () => {
    const scope = computeRecallScope(replay(CONSUME_ALL), 'PRD-001')
    expect(scope.totalByItem).toEqual({ 계란: { qty: 15, unit: '개' }, 계란말이: { qty: 5, unit: '줄' } })
    expect(scope.destinationIds.sort()).toEqual(['DEST-HAPPY', 'DEST-STAR'])
  })

  it('#10 잔량 KEEP_ID: 001-A(8)가 같은 ID로 남고 계란 23개', () => {
    const state = replay(remainderEvents(REMAINDER_POLICY.KEEP_ID))
    const scope = computeRecallScope(state, 'PRD-001')
    expect(state.lots['LOT-001-A'].qty).toBe(8)
    expect(scope.affectedLots.map((l) => l.id).sort()).toEqual(['LOT-001-A', 'LOT-001-B', 'PRD-001'])
    expect(scope.totalByItem['계란'].qty).toBe(23)
  })

  it('#11 잔량 NEW_ID: 001-A-R1(8)이 생기고 001-A는 제외, 계란 23개로 KEEP과 동일', () => {
    const state = replay(remainderEvents(REMAINDER_POLICY.NEW_ID))
    const scope = computeRecallScope(state, 'PRD-001')
    expect(state.lots['LOT-001-A'].stage).toBe(LOT_STAGE.CONSUMED)
    expect(state.lots['LOT-001-A-R1'].qty).toBe(8)
    expect(scope.affectedLots.map((l) => l.id).sort()).toEqual(['LOT-001-A-R1', 'LOT-001-B', 'PRD-001'])
    expect(scope.totalByItem['계란'].qty).toBe(23)
  })
})

describe('computeHighlight / describeEvent', () => {
  it('RECALL 하이라이트: 시작점 DEFECT, 위로 BACKWARD, 형제는 역추적 이후 깊이의 FORWARD', () => {
    const highlight = computeHighlight(replay(BASIC), { kind: 'RECALL', fromId: 'LOT-001-A' })
    expect(highlight['LOT-001-A'].role).toBe(HIGHLIGHT_ROLE.DEFECT)
    expect(highlight['FARM-A']).toEqual({ role: HIGHLIGHT_ROLE.BACKWARD, depth: 2 })
    expect(highlight['LOT-001-B']).toEqual({ role: HIGHLIGHT_ROLE.FORWARD, depth: 3 })
    expect(highlight['DEST-HAPPY']).toEqual({ role: HIGHLIGHT_ROLE.FORWARD, depth: 4 })
  })

  it('모든 이벤트 종류를 한국어 문장으로 설명한다', () => {
    expect(describeEvent(receive())).toBe('입고: 햇살농장(A1234) → LOT-001 계란 30개')
    expect(describeEvent(split('LOT-001'))).toBe('분할: LOT-001 → LOT-001-A(15), LOT-001-B(15)')
    expect(describeEvent({ type: EVENT_TYPE.DISPOSITION, lotIds: ['LOT-001-A'], decision: DISPOSITION.REWORK })).toBe(
      '판정: LOT-001-A → 선별 후 출고',
    )
  })
})
