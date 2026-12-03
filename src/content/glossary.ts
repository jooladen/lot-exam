// v2 Plan FR-21 — 용어 사전. 용어마다 🟢 쉬운 설명 + 🔵 개발자 설명 + 관련 카드 탭 이름
export type GlossaryTerm = { term: string; easy: string; dev: string; cards: string[] }

export const GLOSSARY: GlossaryTerm[] = [
  {
    term: '랏 (Lot)',
    easy: '같은 날 같은 농장에서 온 계란 묶음에 붙인 이름표',
    dev: '같은 조건에서 생산·입고되어 같게 취급되는 수량 단위. ISA-95의 Material Lot',
    cards: ['기본'],
  },
  {
    term: '자식 랏 (Sublot)',
    easy: '큰 묶음을 나눈 작은 묶음. 이름표에 "엄마 이름"이 적혀 있다',
    dev: '부모 랏에서 분할된 랏. 부모-자식 관계를 계보에 기록',
    cards: ['기본'],
  },
  {
    term: '분할 (Split)',
    easy: '한 판을 여러 판으로 나누기. 형제가 생긴다',
    dev: '부모 1 → 자식 N. 수량 합은 보존되고 부모는 소진 처리',
    cards: ['기본'],
  },
  {
    term: '합치기 (Merge)',
    easy: '여러 판을 한 판으로 합치기. 엄마가 여럿이 된다',
    dev: '부모 N → 자식 1. 계보가 트리가 아니라 DAG가 되어 추적 범위가 넓어짐',
    cards: ['A. 합치기'],
  },
  {
    term: '계보 (Genealogy)',
    easy: '랏들의 족보. 누가 누구에게서 나왔는지 적은 가계도',
    dev: '랏·농장·출하처를 노드, 입고·분할·합치기·소비·출하를 간선으로 둔 그래프',
    cards: ['기본', 'A. 합치기', 'B. 소비'],
  },
  {
    term: '역추적 (One step back)',
    easy: '"이거 어디서 왔지?" 족보를 거꾸로 올라가기',
    dev: '간선을 to→from 방향으로 BFS. ISO 22005·EU 178/2002의 직전 공급처 식별 원칙',
    cards: ['기본'],
  },
  {
    term: '정추적 (One step forward)',
    easy: '"이거랑 같이 나온 건 어디 갔지?" 족보를 따라 내려가기',
    dev: '간선을 from→to 방향으로 BFS. 리콜 범위는 정추적이 정한다',
    cards: ['기본'],
  },
  {
    term: 'Hold (보류)',
    easy: '"조사 끝날 때까지 쓰지 마!" 노란 딱지. 아직 불량 확정은 아님',
    dev: '사용·출하를 막는 품질 상태. 진행 상태(창고/출하)와는 별개 축',
    cards: ['기본'],
  },
  {
    term: '판정 (Disposition)',
    easy: 'Hold된 계란을 버릴지, 골라 쓸지, 돌려보낼지 정하기',
    dev: 'MRB 판정: SCRAP / REWORK / RETURN_TO_VENDOR. ISO 9001 8.7 부적합 출력물 관리',
    cards: ['기본'],
  },
  {
    term: '소비 (Consumption)',
    easy: '계란을 써서 계란말이를 만들기. 계란은 사라지지만 기록은 남는다',
    dev: '투입 랏 → 제품 랏 간선. BOM 소비 실적. 끊기면 제품에서 원자재로 못 올라감',
    cards: ['B. 소비'],
  },
  {
    term: '잔량 (Remainder)',
    easy: '쓰고 남은 계란. 이름표를 그대로 둘지 새로 붙일지 회사가 정함',
    dev: 'KEEP_ID(수량만 감소) vs NEW_ID(원 랏 종료 + 새 랏). 범위는 같고 기록 단위가 다름',
    cards: ['C. 잔량'],
  },
  {
    term: '껍데기 번호 (난각 표시)',
    easy: '계란 껍데기에 찍힌 10자리 숫자. 같은 날·같은 농장이면 모두 같다',
    dev: '산란일자 4 + 농장고유번호 5 + 사육환경 1. 단위마다 찍히지만 고유하지 않은 묶음 표시',
    cards: ['D. 낱개 번호'],
  },
  {
    term: '낱개 번호 (Serial)',
    easy: '알마다 다른 번호. "바로 이 알"을 가리킬 수 있다',
    dev: '단위별 고유 ID. 원인이 일부 단위에만 있을 때 리콜을 그 단위로 좁힌다. 비용이 큼',
    cards: ['D. 낱개 번호'],
  },
  {
    term: '용기 (Container·Carrier)',
    easy: '계란을 담는 플라스틱 판. 씻어서 매일 다시 쓴다',
    dev: '자재가 아닌 물적 자원. 랏의 위치 속성일 뿐 계보 간선을 만들지 않음 (FOUP, 팔레트)',
    cards: ['G. 계란판'],
  },
  {
    term: '리콜 범위',
    easy: '문제가 생겼을 때 회수해야 하는 계란 전부',
    dev: '루트(원자재)까지 역추적한 뒤 정추적해 아직 존재하는 랏을 모은 집합. 깊이는 회사 정책',
    cards: ['기본', 'A. 합치기', 'D. 낱개 번호'],
  },
  {
    term: 'ISA-95 (IEC 62264)',
    easy: '공장 시스템끼리 같은 말을 쓰자고 만든 국제 약속',
    dev: '기업 시스템(ERP)과 제조 시스템(MES) 통합 표준. ISO가 아니라 IEC/ISA 계열',
    cards: ['기본', 'G. 계란판'],
  },
]
