// v2 Plan FR-22 — 업종 비교표. 특정 회사의 사실이 아니라 "일반적인 경향"이다 (Plan RISK).
export type IndustryRow = {
  industry: string
  unit: string
  serial: string
  merge: string
  container: string
  basis: string
}

export const INDUSTRY_COLUMNS: { key: keyof IndustryRow; label: string }[] = [
  { key: 'industry', label: '업종' },
  { key: 'unit', label: '추적 단위' },
  { key: 'serial', label: '낱개 번호' },
  { key: 'merge', label: '합치기(Merge)' },
  { key: 'container', label: '용기 관리' },
  { key: 'basis', label: '주요 근거' },
]

export const INDUSTRIES: IndustryRow[] = [
  {
    industry: '🔬 반도체',
    unit: '웨이퍼 랏 (보통 25장 단위)',
    serial: '웨이퍼마다 ID를 새기는 경우가 흔함',
    merge: '실험·수율 분석을 위한 분할·병합이 흔한 편',
    container: '캐리어(FOUP)와 랏의 연결을 엄격히 관리하는 경향',
    basis: '고객사 요구, 업계 표준(SEMI)',
  },
  {
    industry: '🍞 식품',
    unit: '생산 배치·유통기한 단위',
    serial: '드묾 (계란 껍데기 번호처럼 묶음 표시가 일반적)',
    merge: '원료 혼합이 흔해 Merge가 잦은 편',
    container: '팔레트·컨테이너는 주로 물류 단위로 관리',
    basis: 'HACCP, ISO 22000, 식품 이력추적 제도',
  },
  {
    industry: '💊 제약',
    unit: '제조번호(배치) 단위',
    serial: '판매 단위 일련번호를 요구하는 나라가 많음',
    merge: '배치 혼합은 매우 제한적인 경향',
    container: '용기·설비 세척 기록을 엄격히 남기는 경향',
    basis: 'GMP, 의약품 일련번호 제도',
  },
  {
    industry: '🚗 자동차',
    unit: '부품 랏 + 안전부품은 낱개',
    serial: '에어백 등 안전부품은 낱개 번호가 흔함',
    merge: '제한적인 편',
    container: '반복 사용하는 납품 용기를 관리',
    basis: 'IATF 16949, 리콜 제도',
  },
]
