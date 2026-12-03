// v2 Design Ref: §8.1 — 용기(판), 낱개 번호, 원인별 리콜
import { describe, expect, it } from 'vitest'
import { replay } from './applyEvent'
import { formatShellCode } from './describe'
import { computeRecallForCause } from './recallByCause'
import { traceByContainer } from './trace'
import { DISPOSITION, DOMAIN_ERROR_CODE, DomainError, EVENT_TYPE, RECALL_PRECISION } from './types'
import type { LotEvent } from './types'

const FARM_A = { id: 'FARM-A', name: '햇살농장', code: 'A1234' }
const FARM_B = { id: 'FARM-B', name: '푸른농장', code: 'B5678' }
const HAPPY = { id: 'DEST-HAPPY', name: '행복마트' }
const SHELL = '1030A12342'
const serials = (count: number) => Array.from({ length: count }, (_, i) => `S-001-${String(i + 1).padStart(2, '0')}`)
const WASHER_SERIALS = serials(18).slice(10) // S-001-11 ~ S-001-18

const receive = (withSerials: boolean, lotId = 'LOT-001', farm = FARM_A): LotEvent => ({
  type: EVENT_TYPE.RECEIVE,
  farm,
  lotId,
  qty: 30,
  shellCode: SHELL,
  serials: withSerials ? serials(30) : undefined,
})
const split: LotEvent = {
  type: EVENT_TYPE.SPLIT,
  fromLotId: 'LOT-001',
  parts: [
    { lotId: 'LOT-001-A', qty: 15 },
    { lotId: 'LOT-001-B', qty: 15 },
  ],
}
const ship: LotEvent = { type: EVENT_TYPE.SHIP, lotId: 'LOT-001-B', destination: HAPPY }
const load = (lotId: string, containerId: string): LotEvent => ({ type: EVENT_TYPE.LOAD_CONTAINER, lotId, containerId })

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

describe('카드 G — 판(용기) ≠ 랏', () => {
  it('V1 옮겨 담아도 랏 ID는 그대로이고 계보 간선은 늘지 않는다', () => {
    const before = replay([receive(false), load('LOT-001', 'T-01')])
    const after = replay([receive(false), load('LOT-001', 'T-01'), load('LOT-001', 'T-07')])
    expect(after.lots['LOT-001'].containerId).toBe('T-07')
    expect(after.edges).toHaveLength(before.edges.length)
  })

  it('V2 다른 랏이 담긴 판에는 담을 수 없다', () => {
    const events = [receive(false), receive(false, 'LOT-002', FARM_B), load('LOT-001', 'T-01'), load('LOT-002', 'T-01')]
    expectDomainError(() => replay(events), DOMAIN_ERROR_CODE.CONTAINER_OCCUPIED)
  })

  it('V3·V4 비운 판은 재사용되고, 판 번호로 추적하면 무관한 랏이 섞인다', () => {
    const state = replay([
      receive(false),
      load('LOT-001', 'T-01'),
      load('LOT-001', 'T-07'),
      receive(false, 'LOT-002', FARM_B),
      load('LOT-002', 'T-01'),
    ])
    const result = traceByContainer(state, 'LOT-001')
    expect(result.containerIds).toEqual(['T-01', 'T-07'])
    expect(result.lotIds.sort()).toEqual(['LOT-001', 'LOT-002'])
  })
})

describe('카드 D — 낱개 번호와 껍데기 번호', () => {
  it('V5 낱개 번호 개수가 수량과 다르면 INVALID_QTY', () => {
    const bad: LotEvent = { ...receive(false), serials: serials(29) } as LotEvent
    expectDomainError(() => replay([bad]), DOMAIN_ERROR_CODE.INVALID_QTY)
  })

  it('V6·V11 분할하면 낱개 번호가 순서대로 나뉘고 껍데기 번호는 상속된다', () => {
    const state = replay([receive(true), split])
    expect(state.lots['LOT-001-A'].units[0]).toBe('S-001-01')
    expect(state.lots['LOT-001-A'].units.at(-1)).toBe('S-001-15')
    expect(state.lots['LOT-001-B'].units[0]).toBe('S-001-16')
    expect(state.lots['LOT-001-B'].shellCode).toBe(SHELL)
  })

  it('V7 낱개 번호 + 일부 알 원인 → 8개만 (창고 5 + 행복마트 3)', () => {
    const state = replay([receive(true), split, ship])
    const scope = computeRecallForCause(state, 'LOT-001-A', { kind: 'UNITS', serials: WASHER_SERIALS })
    expect(scope.precision).toBe(RECALL_PRECISION.UNIT)
    expect(scope.totalByItem['계란'].qty).toBe(8)
    const byLot = Object.fromEntries(scope.unitDetail.map((d) => [d.lotId, d.serials.length]))
    expect(byLot).toEqual({ 'LOT-001-A': 5, 'LOT-001-B': 3 })
    expect(scope.destinationIds).toEqual(['DEST-HAPPY'])
  })

  it('V8 껍데기 번호만 있으면 일부 알 원인이어도 30개 전체 (어느 알인지 모름)', () => {
    const state = replay([receive(false), split, ship])
    const scope = computeRecallForCause(state, 'LOT-001-A', { kind: 'UNITS', serials: WASHER_SERIALS })
    expect(scope.precision).toBe(RECALL_PRECISION.LOT)
    expect(scope.fallback).toBe(true)
    expect(scope.totalByItem['계란'].qty).toBe(30)
  })

  it('V9 낱개 번호가 있어도 원인이 농장이면 30개 전체', () => {
    const state = replay([receive(true), split, ship])
    const scope = computeRecallForCause(state, 'LOT-001-A', { kind: 'LOT_ROOT' })
    expect(scope.precision).toBe(RECALL_PRECISION.LOT)
    expect(scope.fallback).toBe(false)
    expect(scope.totalByItem['계란'].qty).toBe(30)
  })

  it('V10 REWORK는 불량 칸의 낱개 번호를 제거한다', () => {
    const state = replay([
      receive(true),
      split,
      { type: EVENT_TYPE.DEFECT_FOUND, lotId: 'LOT-001-A', slot: 2 },
      { type: EVENT_TYPE.HOLD, lotIds: ['LOT-001-A'] },
      { type: EVENT_TYPE.DISPOSITION, lotIds: ['LOT-001-A'], decision: DISPOSITION.REWORK },
    ])
    expect(state.lots['LOT-001-A'].units).toHaveLength(14)
    expect(state.lots['LOT-001-A'].units).not.toContain('S-001-03')
  })

  it('껍데기 번호를 산란일자·농장·사육환경으로 띄어 쓴다', () => {
    expect(formatShellCode(SHELL)).toBe('1030 A1234 2')
  })
})
