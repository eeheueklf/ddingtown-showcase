export const FISHER_SKILL_DATA = {
  // [아일랜드] 해양학개론 (경험치 증가)
  OCEAN_STUDY: [
    { lv: 1, point: 1, gold: 5000, stone: 2, effect: 1 },
    { lv: 2, point: 2, gold: 10000, stone: 4, effect: 2 },
    { lv: 3, point: 5, gold: 25000, stone: 10, effect: 3 },
    { lv: 4, point: 10, gold: 100000, stone: 20, effect: 5 },
    { lv: 5, point: 25, gold: 400000, stone: 50, effect: 7 },
    { lv: 6, point: 30, gold: 2000000, stone: 60, effect: 9 },
    { lv: 7, point: 50, gold: 5000000, stone: 100, effect: 15 },
  ],

  // [아일랜드] 일타쌍피 (두 마리 동시 낚시 확률)
  DOUBLE_CATCH: [
    { lv: 1, point: 1, gold: 5000, stone: 2, effect: 1 },
    { lv: 2, point: 25, gold: 500000, stone: 50, effect: 3 },
    { lv: 3, point: 50, gold: 1000000, stone: 100, effect: 10 },
  ],

  // [아일랜드] 심해 채집꾼 (어패류 추가 드롭 확률)
  DEEP_SEA: [
    { lv: 1, point: 1, gold: 10000, stone: 2, effect: 5 },
    { lv: 2, point: 10, gold: 500000, stone: 20, effect: 7 },
    { lv: 3, point: 25, gold: 1000000, stone: 50, effect: 10 },
    { lv: 4, point: 30, gold: 3000000, stone: 60, effect: 15 },
    { lv: 5, point: 50, gold: 5000000, stone: 100, effect: 20 },
  ],

  // [아일랜드] 달밤의 대어 (밤 낚시 전설 물고기 확률)
  NIGHT_LEGEND: [
    { lv: 1, point: 1, gold: 5000, stone: 2, effect: 3 },
    { lv: 2, point: 30, gold: 1000000, stone: 60, effect: 5 },
    { lv: 3, point: 50, gold: 2000000, stone: 100, effect: 7 },
  ],

  // [공용] 떡밥을 뿌려라! (입질 시간 감소 + 접근 시간 감소)
  BAIT: [
    { lv: 1, point: 1, gold: 5000, stone: 2, effect: 5 },
    { lv: 2, point: 3, gold: 10000, stone: 6, effect: 10 },
    { lv: 3, point: 5, gold: 20000, stone: 10, effect: 15 },
    { lv: 4, point: 7, gold: 50000, stone: 14, effect: 20 },
    { lv: 5, point: 10, gold: 100000, stone: 20, effect: 25 },
    { lv: 6, point: 25, gold: 300000, stone: 50, effect: 30 },
    { lv: 7, point: 40, gold: 500000, stone: 80, effect: 40 },
    { lv: 8, point: 80, gold: 1000000, stone: 160, effect: 50 },
    { lv: 9, point: 100, gold: 3000000, stone: 200, effect: 60 },
    { lv: 10, point: 150, gold: 7000000, stone: 300, effect: 70 },
  ],

  // [아일랜드] 조개 좀 사조개 (공예품 판매가 증가)
  CRAFT_PRICE: [
    { lv: 1, point: 1, gold: 5000, stone: 2, effect: 5 },
    { lv: 2, point: 3, gold: 10000, stone: 6, effect: 7 },
    { lv: 3, point: 5, gold: 100000, stone: 10, effect: 10 },
    { lv: 4, point: 7, gold: 1000000, stone: 14, effect: 15 },
    { lv: 5, point: 10, gold: 3000000, stone: 20, effect: 20 },
    { lv: 6, point: 50, gold: 5000000, stone: 100, effect: 30 },
    { lv: 7, point: 70, gold: 7000000, stone: 140, effect: 40 },
    { lv: 8, point: 90, gold: 10000000, stone: 180, effect: 50 },
  ],

  // [아일랜드] 프리미엄 한정가 (연금품 판매가 증가)
  ALCHEMY_PRICE: [
    { lv: 1, point: 1, gold: 5000, stone: 2, effect: 5 },
    { lv: 2, point: 3, gold: 15000, stone: 6, effect: 7 },
    { lv: 3, point: 5, gold: 200000, stone: 10, effect: 9 },
    { lv: 4, point: 30, gold: 1000000, stone: 60, effect: 12 },
    { lv: 5, point: 60, gold: 5000000, stone: 120, effect: 15 },
    { lv: 6, point: 80, gold: 7000000, stone: 160, effect: 20 },
    { lv: 7, point: 100, gold: 10000000, stone: 200, effect: 25 },
    { lv: 8, point: 130, gold: 15000000, stone: 260, effect: 30 },
  ],

  // [아일랜드] 치솟는 생선값 (물고기 판매가 증가)
  FISH_PRICE: [
    { lv: 1, point: 1, gold: 5000, stone: 2, effect: 2 },
    { lv: 2, point: 3, gold: 15000, stone: 6, effect: 5 },
    { lv: 3, point: 10, gold: 50000, stone: 20, effect: 7 },
    { lv: 4, point: 20, gold: 500000, stone: 40, effect: 10 },
    { lv: 5, point: 30, gold: 1000000, stone: 60, effect: 20 },
  ],

  // [공용] 열대어를 찾아서 (열대어 낚시 확률)
  TROPICAL_FISH: [
    { lv: 1, point: 1, gold: 100000, stone: 2, effect: 3.0 },
    { lv: 2, point: 5, gold: 500000, stone: 10, effect: 3.2 },
    { lv: 3, point: 25, gold: 1000000, stone: 50, effect: 3.5 },
  ],

  // [아일랜드] 물 흐르듯 술술 (제작 시간 감소)
  TIME_REDUCTION: [
    { lv: 1, point: 10, gold: 5000, stone: 20, effect: 10 },
    { lv: 2, point: 30, gold: 1000000, stone: 60, effect: 20 },
    { lv: 3, point: 50, gold: 3000000, stone: 100, effect: 30 },
    { lv: 4, point: 70, gold: 5000000, stone: 140, effect: 50 },
    { lv: 5, point: 100, gold: 7000000, stone: 200, effect: 70 },
  ],

  // [아일랜드] 별별별! (3성 등급 어패류 확률 증가)
  STAR_STAR: [
    { lv: 1, point: 10, gold: 5000, stone: 20, effect: 1 },
    { lv: 2, point: 30, gold: 1000000, stone: 60, effect: 3 },
    { lv: 3, point: 50, gold: 3000000, stone: 100, effect: 5 },
    { lv: 4, point: 70, gold: 5000000, stone: 140, effect: 7 },
    { lv: 5, point: 100, gold: 7000000, stone: 200, effect: 10 },
    { lv: 6, point: 150, gold: 10000000, stone: 300, effect: 15 },
  ],

  // [아일랜드] 낚싯줄에 걸린 비밀 (열쇠 조각 낚시 확률)
  KEY_FRAGMENT: [
    { lv: 1, point: 1, gold: 5000, stone: 2, effect: 0.5 },
    { lv: 2, point: 3, gold: 200000, stone: 6, effect: 1.0 },
    { lv: 3, point: 10, gold: 300000, stone: 20, effect: 1.5 },
    { lv: 4, point: 25, gold: 500000, stone: 50, effect: 2.0 },
    { lv: 5, point: 40, gold: 1000000, stone: 80, effect: 2.5 },
    { lv: 6, point: 70, gold: 3000000, stone: 140, effect: 3.0 },
    { lv: 7, point: 100, gold: 5000000, stone: 200, effect: 3.5 },
    { lv: 8, point: 150, gold: 7000000, stone: 300, effect: 4.0 },
  ],

  // [아일랜드] 폭풍의 낚시꾼 (비 오는 날 신화 물고기 확률)
  STORM_FISHER: [
    { lv: 1, point: 1, gold: 5000, stone: 2, effect: 1.0 },
    { lv: 2, point: 7, gold: 15000, stone: 14, effect: 1.5 },
    { lv: 3, point: 10, gold: 100000, stone: 20, effect: 2.0 },
    { lv: 4, point: 30, gold: 700000, stone: 60, effect: 2.5 },
    { lv: 5, point: 50, gold: 1000000, stone: 100, effect: 3.0 },
  ],

  // [아일랜드] 조개 무한리필 (조개 등장 확률 증가)
  CLAM_REFILL: [
    { lv: 1, point: 1, gold: 10000, stone: 2, effect: 1 },
    { lv: 2, point: 3, gold: 30000, stone: 6, effect: 2 },
    { lv: 3, point: 7, gold: 50000, stone: 14, effect: 3 },
    { lv: 4, point: 10, gold: 300000, stone: 20, effect: 4 },
    { lv: 5, point: 20, gold: 700000, stone: 40, effect: 5 },
    { lv: 6, point: 35, gold: 1000000, stone: 70, effect: 6 },
    { lv: 7, point: 70, gold: 3000000, stone: 140, effect: 7 },
    { lv: 8, point: 100, gold: 5000000, stone: 200, effect: 8 },
    { lv: 9, point: 120, gold: 7000000, stone: 240, effect: 9 },
    { lv: 10, point: 150, gold: 15000000, stone: 300, effect: 10 },
  ],

  // [아일랜드] 바다처럼 넓은 (해양 제작 시설 대기 슬롯 증가)
  CRAFT_SLOT: [
    { lv: 1, point: 10, gold: 10000, stone: 20, effect: 5 },
    { lv: 2, point: 30, gold: 500000, stone: 60, effect: 6 },
    { lv: 3, point: 50, gold: 1000000, stone: 100, effect: 7 },
    { lv: 4, point: 70, gold: 3000000, stone: 140, effect: 8 },
    { lv: 5, point: 100, gold: 5000000, stone: 200, effect: 9 },
  ],

  // [공용] 오션오더 더 더! (오션오더 일일 제한 증가)
  OCEAN_ORDER: [
    { lv: 1, point: 1, gold: 10000, stone: 2, effect: 12 },
    { lv: 2, point: 30, gold: 1000000, stone: 60, effect: 14 },
    { lv: 3, point: 50, gold: 2000000, stone: 100, effect: 16 },
    { lv: 4, point: 70, gold: 3000000, stone: 140, effect: 18 },
    { lv: 5, point: 100, gold: 5000000, stone: 200, effect: 20 },
  ],

  // [아일랜드] 보물 사냥꾼 (녹슨 상자 낚시 확률)
  TREASURE_HUNTER: [
    { lv: 1, point: 1, gold: 5000, stone: 2, effect: 2.5 },
    { lv: 2, point: 3, gold: 200000, stone: 6, effect: 3.0 },
    { lv: 3, point: 10, gold: 300000, stone: 20, effect: 3.5 },
    { lv: 4, point: 25, gold: 500000, stone: 50, effect: 4.0 },
    { lv: 5, point: 40, gold: 1000000, stone: 80, effect: 4.5 },
    { lv: 6, point: 70, gold: 3000000, stone: 140, effect: 5.0 },
    { lv: 7, point: 100, gold: 5000000, stone: 200, effect: 5.5 },
    { lv: 8, point: 150, gold: 7000000, stone: 300, effect: 6.0 },
  ],

  // [아일랜드] 증류실 확장 공사 (연금 제작 시설 대기 슬롯 증가)
  ALCHEMY_SLOT: [
    { lv: 1, point: 10, gold: 10000, stone: 20, effect: 5 },
    { lv: 2, point: 30, gold: 500000, stone: 60, effect: 6 },
    { lv: 3, point: 50, gold: 1000000, stone: 100, effect: 7 },
    { lv: 4, point: 70, gold: 3000000, stone: 140, effect: 8 },
    { lv: 5, point: 100, gold: 5000000, stone: 200, effect: 9 },
  ],

  // [아일랜드] 연금은 계속된다 (정밀 연금 제작 시설 대기 슬롯 증가)
  PRECISION_ALCHEMY_SLOT: [
    { lv: 1, point: 15, gold: 10000, stone: 30, effect: 5 },
    { lv: 2, point: 35, gold: 700000, stone: 70, effect: 6 },
    { lv: 3, point: 50, gold: 1500000, stone: 100, effect: 7 },
    { lv: 4, point: 70, gold: 2000000, stone: 140, effect: 8 },
    { lv: 5, point: 120, gold: 3000000, stone: 240, effect: 9 },
  ],

  // [아일랜드] 수리수리 마수리! (낚시 어선 일일 수리 제한 증가)
  SHIP_REPAIR: [
    { lv: 1, point: 30, gold: 1000000, stone: 60, effect: 6 },
    { lv: 2, point: 50, gold: 2000000, stone: 100, effect: 7 },
    { lv: 3, point: 70, gold: 3000000, stone: 140, effect: 8 },
    { lv: 4, point: 90, gold: 4000000, stone: 180, effect: 9 },
    { lv: 5, point: 100, gold: 5000000, stone: 200, effect: 10 },
  ],

  // [아일랜드] 탐나는 탐사선 (고급 등급 탐사선 등장)
  SHIP_GRADE: [
    { lv: 1, point: 96, gold: 5000000, stone: 192, effect: 20 },
    { lv: 2, point: 136, gold: 10000000, stone: 272, effect: 10 },
  ],

  // [아일랜드] 다다익 "선" (탐사선 수 증가)
  SHIP_COUNT: [
    { lv: 1, point: 56, gold: 3000000, stone: 112, effect: 1 },
    { lv: 2, point: 96, gold: 5000000, stone: 192, effect: 2 },
    { lv: 3, point: 136, gold: 10000000, stone: 272, effect: 3 },
  ],

  // [세레니티] 나를 키워라 (수중 어획 시 반려 물고기 등장 확률)
  RAISE_ME: [
    { lv: 1, point: 1, gold: 5000, stone: 2, effect: 0.5 },
    { lv: 2, point: 5, gold: 50000, stone: 10, effect: 1 },
    { lv: 3, point: 10, gold: 1000000, stone: 20, effect: 1.5 },
    { lv: 4, point: 25, gold: 2000000, stone: 50, effect: 2 },
    { lv: 5, point: 30, gold: 3000000, stone: 60, effect: 2.5 },
  ],

  // [세레니티] 수질 유지 기술 (반려 물고기 스탯 하락 주기 증가)
  WATER_QUALITY: [
    { lv: 1, point: 1, gold: 10000, stone: 2, effect: 11 },
    { lv: 2, point: 15, gold: 1500000, stone: 30, effect: 14 },
    { lv: 3, point: 35, gold: 3500000, stone: 70, effect: 17 },
    { lv: 4, point: 70, gold: 7000000, stone: 140, effect: 20 },
  ],

  // [세레니티] 수중 밀집 구역 (수족관 반려 물고기 수용 인원 증가)
  DENSE_ZONE: [
    { lv: 1, point: 25, gold: 2500000, stone: 50, effect: 1 },
    { lv: 2, point: 50, gold: 4500000, stone: 100, effect: 2 },
  ],

  // [세레니티] 귀하게 자란 티 (반려어 방생 대금 증가)
  NOBLY_RAISED: [
    { lv: 1, point: 1, gold: 10000, stone: 2, effect: 1 },
    { lv: 2, point: 3, gold: 30000, stone: 6, effect: 2 },
    { lv: 3, point: 5, gold: 50000, stone: 10, effect: 3 },
    { lv: 4, point: 7, gold: 300000, stone: 14, effect: 4 },
    { lv: 5, point: 10, gold: 500000, stone: 20, effect: 5 },
    { lv: 6, point: 15, gold: 1000000, stone: 30, effect: 6 },
    { lv: 7, point: 20, gold: 2000000, stone: 40, effect: 10 },
    { lv: 8, point: 30, gold: 3000000, stone: 60, effect: 15 },
    { lv: 9, point: 45, gold: 4500000, stone: 90, effect: 30 },
    { lv: 10, point: 70, gold: 7000000, stone: 140, effect: 50 },
  ],
};
