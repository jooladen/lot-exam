// 시나리오 공통 데이터: 농장·출하처, 표준 근거 문구(배지), 이벤트 생성 헬퍼
// Plan RISK: 표준 인용은 확인된 조항만 쓴다. 회사마다 다른 것은 COMPANY 배지로 분리한다.
import { EVENT_TYPE } from '../domain/types'
import type { Destination, Disposition, Farm, LotEvent, LotQty, NodeId, RemainderPolicy } from '../domain/types'
import { BADGE_KIND } from './types'
import type { Badge } from './types'

export const FARM_SUNNY: Farm = { id: 'FARM-A', name: '햇살농장', code: 'A1234' }
export const FARM_GREEN: Farm = { id: 'FARM-B', name: '푸른농장', code: 'B5678' }

export const DEST_HAPPY: Destination = { id: 'DEST-HAPPY', name: '행복마트' }
export const DEST_HANBIT: Destination = { id: 'DEST-HANBIT', name: '한빛마트' }
export const DEST_STAR: Destination = { id: 'DEST-STAR', name: '별빛편의점' }

export const TRAY_SIZE = 30
export const HALF_TRAY = 15
export const ROLLED_OMELET = { itemName: '계란말이', unit: '줄' } as const

const iso = (label: string, ref: string): Badge => ({ kind: BADGE_KIND.ISO, label, ref })
const isa = (label: string, ref: string): Badge => ({ kind: BADGE_KIND.ISA95, label, ref })
const law = (label: string, ref: string): Badge => ({ kind: BADGE_KIND.LAW, label, ref })
export const company = (label: string, ref: string): Badge => ({ kind: BADGE_KIND.COMPANY, label, ref })

export const BADGES = {
  identification: iso(
    'ISO 9001 식별',
    'ISO 9001:2015 8.5.2 식별 및 추적성 — 조직은 출력물을 식별하기 위해 적절한 수단을 사용해야 한다.',
  ),
  status: iso(
    'ISO 9001 상태 식별',
    'ISO 9001:2015 8.5.2 — 생산 전 과정에서 모니터링·측정 요구사항에 대한 출력물의 상태를 식별해야 한다. Hold는 이 "상태"의 한 예다.',
  ),
  traceability: iso(
    'ISO 9000 추적성',
    'ISO 9000:2015 3.6.13 추적성 — 대상의 이력, 적용 또는 위치를 추적하는 능력. 9001 8.5.2는 추적성이 요구될 때 고유 식별과 기록 보유를 요구한다.',
  ),
  oneStepBack: iso(
    '한 단계 뒤 (One step back)',
    'ISO 22005(사료·식품 사슬 추적성)와 EU 규정 178/2002 제18조의 공통 원칙 — 각 단계는 직전 공급처(어디서 왔나)를 식별할 수 있어야 한다.',
  ),
  oneStepForward: iso(
    '한 단계 앞 (One step forward)',
    'ISO 22005와 EU 규정 178/2002 제18조의 공통 원칙 — 각 단계는 직후 인도처(어디로 갔나)를 식별할 수 있어야 한다. 단계를 이어 붙이면 전체 사슬이 추적된다.',
  ),
  nonconforming: iso(
    'ISO 9001 부적합 관리',
    'ISO 9001:2015 8.7 부적합 출력물의 관리 — 의도하지 않은 사용·인도를 막고, 시정·격리·반품·공급 중단·고객 통보·특채 승인 등의 조치를 취해야 한다.',
  ),
  materialLot: isa(
    'ISA-95 Material Lot',
    'ISA-95(IEC 62264) 자재 모델 — Material Lot은 고유하게 식별되는 자재의 수량이다. 표준은 ISO가 아니라 IEC/ISA 계열이다.',
  ),
  sublot: isa(
    'ISA-95 Sublot·계보',
    'ISA-95(IEC 62264) — Material Sublot은 랏의 일부를 따로 식별한 단위다. 부모-자식 관계를 남겨야 계보(Genealogy)를 따라갈 수 있다.',
  ),
  consumption: isa(
    'ISA-95 자재 소비',
    'ISA-95(IEC 62264) 생산 실적 — 어떤 자재 랏을 얼마나 소비(Consumed)해 어떤 랏을 생산(Produced)했는지 기록해 원자재와 제품을 연결한다.',
  ),
  splitPolicy: company(
    '분할 규칙',
    '몇 개로 쪼갤지, 자식 랏 ID를 어떻게 붙일지(-A/-B, 일련번호, 날짜 포함 등)는 표준이 아니라 회사가 정한다.',
  ),
  recallDepth: company(
    '리콜 깊이',
    '어디까지 거슬러 올라가 범위를 잡을지는 회사 정책이다. 이 앱은 원인이 농장이라고 가정해 원자재 랏(루트)까지 올라간 뒤 전부 내려오는 보수적 방식을 쓴다.',
  ),
  dispositionAuthority: company(
    '판정 기준·권한',
    '누가(품질팀, MRB 위원회) 어떤 기준으로 폐기·선별·반품을 결정하는지는 회사 절차서가 정한다.',
  ),
  // v2
  shellMarking: law(
    '난각 표시',
    '한국 축산물 표시기준 — 계란 껍데기에 산란일자 4자리 + 농장고유번호 5자리 + 사육환경번호 1자리를 표시한다 (산란일자 표시는 2019년 시행). 같은 날·같은 농장·같은 사육환경이면 숫자가 같으므로 낱개 번호가 아니라 묶음 표시다.',
  ),
  uniqueIdentification: iso(
    'ISO 9001 고유 식별',
    'ISO 9001:2015 8.5.2 — 추적성이 요구사항이면 출력물의 고유 식별을 관리해야 한다. "고유"의 단위가 낱개인지 묶음인지는 표준이 정하지 않는다.',
  ),
  serialCost: company(
    '낱개 번호 비용',
    '낱개 번호는 찍고, 읽고, 공정마다 기록하는 비용이 든다. 개체 결함이 치명적인 부품(예: 자동차 안전부품)이나 법이 요구하는 품목(예: 의료기기 고유식별 UDI)에서 주로 쓰는 경향이 있다.',
  ),
  causeInvestigation: company(
    '원인 조사',
    '원인이 원자재(농장) 전체인지, 특정 시간대·설비의 일부 제품인지 판단하는 절차는 회사가 정한다. 낱개 번호와 공정 기록이 있어야 "일부"로 좁힐 수 있다.',
  ),
  containerModel: isa(
    'ISA-95 자재 vs 물적 자원',
    'ISA-95(IEC 62264)는 자재(Material)와 설비·물적 자산(Equipment, Physical Asset)을 다른 모델로 정의한다. 판·캐리어·팔레트 같은 용기는 보통 후자로 다루며, 자재 랏과 섞지 않는다.',
  ),
  containerPolicy: company(
    '용기 관리',
    '용기 번호를 랏과 연결해 기록할지, 용기 세척 이력을 관리할지는 회사 정책이다. 반도체(웨이퍼 캐리어)나 제약(세척 기록)은 엄격한 경향이 있다.',
  ),
} as const

export const ev = {
  receive: (farm: Farm, lotId: NodeId, qty = TRAY_SIZE, marks: { shellCode?: string; serials?: string[] } = {}): LotEvent => ({
    type: EVENT_TYPE.RECEIVE,
    farm,
    lotId,
    qty,
    ...marks,
  }),
  load: (lotId: NodeId, containerId: NodeId): LotEvent => ({ type: EVENT_TYPE.LOAD_CONTAINER, lotId, containerId }),
  splitHalf: (fromLotId: NodeId): LotEvent => ({
    type: EVENT_TYPE.SPLIT,
    fromLotId,
    parts: [
      { lotId: `${fromLotId}-A`, qty: HALF_TRAY },
      { lotId: `${fromLotId}-B`, qty: HALF_TRAY },
    ],
  }),
  merge: (fromLotIds: NodeId[], toLotId: NodeId): LotEvent => ({ type: EVENT_TYPE.MERGE, fromLotIds, toLotId }),
  consume: (inputs: LotQty[], lotId: NodeId, qty: number, remainderPolicy: RemainderPolicy): LotEvent => ({
    type: EVENT_TYPE.CONSUME,
    inputs,
    product: { lotId, qty, ...ROLLED_OMELET },
    remainderPolicy,
  }),
  ship: (lotId: NodeId, destination: Destination): LotEvent => ({ type: EVENT_TYPE.SHIP, lotId, destination }),
  hold: (lotIds: NodeId[]): LotEvent => ({ type: EVENT_TYPE.HOLD, lotIds }),
  defect: (lotId: NodeId, slot: number): LotEvent => ({ type: EVENT_TYPE.DEFECT_FOUND, lotId, slot }),
  disposition: (lotIds: NodeId[], decision: Disposition): LotEvent => ({ type: EVENT_TYPE.DISPOSITION, lotIds, decision }),
}
