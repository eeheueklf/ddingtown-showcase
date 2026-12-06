// ── Domain types ─────────────────────────────────────────────────────────────

export const SEAFOOD_TYPES = ["굴", "소라", "문어", "미역", "성게"] as const;
export const SEAFOOD_TYPES_SORT = ["굴", "문어", "미역", "성게", "소라"] as const;
export type SeafoodType = typeof SEAFOOD_TYPES[number];

export const STAR_LEVELS = [1, 2, 3] as const;
export type StarLevel = typeof STAR_LEVELS[number];

export const TIERS = [0, 1, 2, 3] as const;
export type RecipeTier = typeof TIERS[number];

export const SUB_MATERIALS = [
  "점토", "모래", "흙", "자갈", "화강암",
  "깐새우", "도미회", "청어회", "금붕어회", "농어회",
  "참나무잎", "가문비나무잎", "자작나무잎", "벚나무잎", "짙은참나무잎", "해초",
  "켈프 더미", "철주괴", "금주괴", "다이아몬드", "레드스톤블록", "청금석블록",
  "불우렁쉥이", "유리병", "네더랙", "마그마블록", "영혼흙", "진홍빛자루", "뒤틀린자루",
  "발광열매", "죽은관산호블록", "죽은사방산호블록", "죽은거품산호블록", "죽은불산호블록", "죽은뇌산호블록"
] as const;
export type SubMaterial = typeof SUB_MATERIALS[number];

// ── SLUG & Metadata ───────────────────────────────────

export const SEAFOOD_SLUG: Record<SeafoodType, string> = {
  "굴": "oyster",
  "소라": "conch",
  "미역": "seaweed",
  "성게": "sea_urchin",
  "문어": "octopus",
};

// ✅ 부재료 이미지 매핑 추가
export const SUB_MATERIAL_SLUG: Record<SubMaterial, string> = {
  "깐새우": "fish_piece_shrimp", "도미회": "fish_sea_piece_bream", "청어회": "fish_piece_herring", "금붕어회": "fish_piece_goldfish", "농어회": "fish_sea_piece_bass",
  "점토": "clay", "모래": "sand", "흙": "dirt", "자갈": "gravel", "화강암": "granite",
  "해초": "seagrass", "참나무잎": "oak_leaves", "가문비나무잎": "spruce_leaves", "자작나무잎": "birch_leaves", "벚나무잎": "cherry_leaves", "짙은참나무잎": "dark_oak_leaves",
  "켈프 더미": "kelp_stack", "철주괴": "iron_ingot", "금주괴": "gold_ingot", "다이아몬드": "diamond", "레드스톤블록": "redstone_block", "청금석블록": "lapis_block",
  "불우렁쉥이": "sea_pickles", "유리병": "glass_bottle", "네더랙": "netherrack", "마그마블록": "magma_block", "영혼흙": "soul_soil",
  "진홍빛자루": "crimson_nylium", "뒤틀린자루": "warped_wart", "발광열매": "glow_berries",
  "죽은관산호블록": "tube_coral_block", "죽은사방산호블록": "horn_coral_block", "죽은거품산호블록": "bubble_coral_block", "죽은불산호블록": "fire_coral_block", "죽은뇌산호블록": "brain_coral_block",
};

export const SHADOW_CAP: Record<StarLevel, number> = { 1: 850, 2: 1850, 3: 3630 };

export type CraftingItemName =
  | "수호의 정수" | "파동의 정수" | "혼란의 정수" | "생명의 정수" | "부식의 정수"
  | "물결 수호의 핵" | "파동 오염의 핵" | "질서 파괴의 핵" | "활력 붕괴의 핵" | "침식 방어의 핵"
  | "수호 에센스" | "파동 에센스" | "혼란 에센스" | "생명 에센스" | "부식 에센스"
  | "활기 보존의 결정" | "파도 침식의 결정" | "방어 오염의 결정" | "격류 재생의 결정" | "맹독 혼란의 결정"
  | "수호의 엘릭서" | "파동의 엘릭서" | "혼란의 엘릭서" | "생명의 엘릭서" | "부식의 엘릭서"
  | "불멸 재생의 영약" | "파동 장벽의 영약" | "타락 침식의 영약" | "생명 광란의 영약" | "맹독 파동의 영약"
  | "영생의 아쿠티스" | "크라켄의 광란체" | "리바이던의 깃털"
  | "해구의 파동 코어" | "침묵의 심해 비약" | "청해룡의 날개"
  | "아쿠아 펄스 파편" | "나우틸러스의 손" | "무저의 척추"
  | "추출된 희석액";

export interface IngredientRequirement {
  seafood: SeafoodType;
  star: StarLevel;
  amount: number;
}

export interface Recipe {
  id: string;
  name: string;
  tier: RecipeTier;
  baseValue: number;
  req: IngredientRequirement[];
  subs: Partial<Record<SubMaterial, number>>;
}

export type Component =
  | { type: "seafood"; name: SeafoodType; star: StarLevel; amount: number }
  | { type: "sub"; name: SubMaterial; amount: number }
  | { type: "item"; name: CraftingItemName; amount: number };

interface CraftingDefinition {
  id: string;
  tier: RecipeTier;
  ingredients: Component[];
  produces?: number;
  baseValue?: number;
}

// ── 3. 데이터 완전 통합 (MASTER_DATA) ──────────────────────────────────────────


export const MASTER_DATA: Record<CraftingItemName, CraftingDefinition> = {
  // --- 1성 라인 (정수 -> 핵) ---
  "수호의 정수": { id: "t1_1star_blue", tier: 1, produces: 2, ingredients: [{ type: "seafood", name: "굴", star: 1, amount: 2 }, { type: "sub", name: "점토", amount: 2 }] },
  "파동의 정수": { id: "t1_1star_orange", tier: 1, produces: 2, ingredients: [{ type: "seafood", name: "소라", star: 1, amount: 2 }, { type: "sub", name: "모래", amount: 4 }] },
  "생명의 정수": { id: "t1_1star_red", tier: 1, produces: 2, ingredients: [{ type: "seafood", name: "미역", star: 1, amount: 2 }, { type: "sub", name: "자갈", amount: 4 }] },
  "부식의 정수": { id: "t1_1star_green", tier: 1, produces: 2, ingredients: [{ type: "seafood", name: "성게", star: 1, amount: 2 }, { type: "sub", name: "화강암", amount: 2 }] },
  "혼란의 정수": { id: "t1_1star_purple", tier: 1, produces: 2, ingredients: [{ type: "seafood", name: "문어", star: 1, amount: 2 }, { type: "sub", name: "흙", amount: 8 }] },

  "물결 수호의 핵": { id: "t2_1star_blue", tier: 1, ingredients: [{ type: "item", name: "수호의 정수", amount: 1 }, { type: "item", name: "파동의 정수", amount: 1 }, { type: "sub", name: "깐새우", amount: 1 }] },
  "파동 오염의 핵": { id: "t2_1star_orange", tier: 1, ingredients: [{ type: "item", name: "파동의 정수", amount: 1 }, { type: "item", name: "혼란의 정수", amount: 1 }, { type: "sub", name: "도미회", amount: 1 }] },
  "질서 파괴의 핵": { id: "t2_1star_purple", tier: 1, ingredients: [{ type: "item", name: "혼란의 정수", amount: 1 }, { type: "item", name: "생명의 정수", amount: 1 }, { type: "sub", name: "청어회", amount: 1 }] },
  "활력 붕괴의 핵": { id: "t2_1star_red", tier: 1, ingredients: [{ type: "item", name: "생명의 정수", amount: 1 }, { type: "item", name: "부식의 정수", amount: 1 }, { type: "sub", name: "금붕어회", amount: 1 }] },
  "침식 방어의 핵": { id: "t2_1star_green", tier: 1, ingredients: [{ type: "item", name: "부식의 정수", amount: 1 }, { type: "item", name: "수호의 정수", amount: 1 }, { type: "sub", name: "농어회", amount: 1 }] },

  "수호 에센스": { id: "t1_2star_blue", tier: 2, produces: 2, ingredients: [{ type: "seafood", name: "굴", star: 2, amount: 2 }, { type: "sub", name: "해초", amount: 6 }, { type: "sub", name: "참나무잎", amount: 6 }] },
  "파동 에센스": { id: "t1_2star_orange", tier: 2, produces: 2, ingredients: [{ type: "seafood", name: "소라", star: 2, amount: 2 }, { type: "sub", name: "해초", amount: 6 }, { type: "sub", name: "가문비나무잎", amount: 6 }] },
  "혼란 에센스": { id: "t1_2star_purple", tier: 2, produces: 2, ingredients: [{ type: "seafood", name: "문어", star: 2, amount: 2 }, { type: "sub", name: "해초", amount: 6 }, { type: "sub", name: "자작나무잎", amount: 6 }] },
  "생명 에센스": { id: "t1_2star_red", tier: 2, produces: 2, ingredients: [{ type: "seafood", name: "미역", star: 2, amount: 2 }, { type: "sub", name: "해초", amount: 6 }, { type: "sub", name: "벚나무잎", amount: 6 }] },
  "부식 에센스": { id: "t1_2star_green", tier: 2, produces: 2, ingredients: [{ type: "seafood", name: "성게", star: 2, amount: 2 }, { type: "sub", name: "해초", amount: 6 }, { type: "sub", name: "짙은참나무잎", amount: 6 }] },

  "활기 보존의 결정": { id: "t2_2star_blue", tier: 2, ingredients: [{ type: "item", name: "수호 에센스", amount: 1 }, { type: "item", name: "생명 에센스", amount: 1 }, { type: "sub", name: "켈프 더미", amount: 2 }, { type: "sub", name: "청금석블록", amount: 1 }] },
  "파도 침식의 결정": { id: "t2_2star_orange", tier: 2, ingredients: [{ type: "item", name: "파동 에센스", amount: 1 }, { type: "item", name: "부식 에센스", amount: 1 }, { type: "sub", name: "켈프 더미", amount: 2 }, { type: "sub", name: "레드스톤블록", amount: 1 }] },
  "방어 오염의 결정": { id: "t2_2star_purple", tier: 2, ingredients: [{ type: "item", name: "혼란 에센스", amount: 1 }, { type: "item", name: "수호 에센스", amount: 1 }, { type: "sub", name: "켈프 더미", amount: 2 }, { type: "sub", name: "철주괴", amount: 3 }] },
  "격류 재생의 결정": { id: "t2_2star_red", tier: 2, ingredients: [{ type: "item", name: "생명 에센스", amount: 1 }, { type: "item", name: "파동 에센스", amount: 1 }, { type: "sub", name: "켈프 더미", amount: 2 }, { type: "sub", name: "금주괴", amount: 2 }] },
  "맹독 혼란의 결정": { id: "t2_2star_green", tier: 2, ingredients: [{ type: "item", name: "부식 에센스", amount: 1 }, { type: "item", name: "혼란 에센스", amount: 1 }, { type: "sub", name: "켈프 더미", amount: 2 }, { type: "sub", name: "다이아몬드", amount: 1 }] },

  "수호의 엘릭서": { id: "t1_3star_blue", tier: 3, ingredients: [{ type: "seafood", name: "굴", star: 3, amount: 1 }, { type: "sub", name: "불우렁쉥이", amount: 2 }, { type: "sub", name: "유리병", amount: 3 }, { type: "sub", name: "네더랙", amount: 8 }] },
  "파동의 엘릭서": { id: "t1_3star_orange", tier: 3, ingredients: [{ type: "seafood", name: "소라", star: 3, amount: 1 }, { type: "sub", name: "불우렁쉥이", amount: 2 }, { type: "sub", name: "유리병", amount: 3 }, { type: "sub", name: "마그마블록", amount: 4 }] },
  "혼란의 엘릭서": { id: "t1_3star_purple", tier: 3, ingredients: [{ type: "seafood", name: "문어", star: 3, amount: 1 }, { type: "sub", name: "불우렁쉥이", amount: 2 }, { type: "sub", name: "유리병", amount: 3 }, { type: "sub", name: "영혼흙", amount: 4 }] },
  "생명의 엘릭서": { id: "t1_3star_red", tier: 3, ingredients: [{ type: "seafood", name: "미역", star: 3, amount: 1 }, { type: "sub", name: "불우렁쉥이", amount: 2 }, { type: "sub", name: "유리병", amount: 3 }, { type: "sub", name: "진홍빛자루", amount: 4 }] },
  "부식의 엘릭서": { id: "t1_3star_green", tier: 3, ingredients: [{ type: "seafood", name: "성게", star: 3, amount: 1 }, { type: "sub", name: "불우렁쉥이", amount: 2 }, { type: "sub", name: "유리병", amount: 3 }, { type: "sub", name: "뒤틀린자루", amount: 4 }] },

  "불멸 재생의 영약": { id: "t2_3star_blue", tier: 3, ingredients: [{ type: "item", name: "수호의 엘릭서", amount: 1 }, { type: "item", name: "생명의 엘릭서", amount: 1 }, { type: "sub", name: "켈프 더미", amount: 3 }, { type: "sub", name: "발광열매", amount: 4 }, { type: "sub", name: "죽은관산호블록", amount: 2 }] },
  "파동 장벽의 영약": { id: "t2_3star_orange", tier: 3, ingredients: [{ type: "item", name: "파동의 엘릭서", amount: 1 }, { type: "item", name: "수호의 엘릭서", amount: 1 }, { type: "sub", name: "켈프 더미", amount: 3 }, { type: "sub", name: "발광열매", amount: 4 }, { type: "sub", name: "죽은사방산호블록", amount: 2 }] },
  "타락 침식의 영약": { id: "t2_3star_purple", tier: 3, ingredients: [{ type: "item", name: "혼란의 엘릭서", amount: 1 }, { type: "item", name: "부식의 엘릭서", amount: 1 }, { type: "sub", name: "켈프 더미", amount: 3 }, { type: "sub", name: "발광열매", amount: 4 }, { type: "sub", name: "죽은거품산호블록", amount: 2 }] },
  "생명 광란의 영약": { id: "t2_3star_red", tier: 3, ingredients: [{ type: "item", name: "생명의 엘릭서", amount: 1 }, { type: "item", name: "혼란의 엘릭서", amount: 1 }, { type: "sub", name: "켈프 더미", amount: 3 }, { type: "sub", name: "발광열매", amount: 4 }, { type: "sub", name: "죽은불산호블록", amount: 2 }] },
  "맹독 파동의 영약": { id: "t2_3star_green", tier: 3, ingredients: [{ type: "item", name: "부식의 엘릭서", amount: 1 }, { type: "item", name: "파동의 엘릭서", amount: 1 }, { type: "sub", name: "켈프 더미", amount: 3 }, { type: "sub", name: "발광열매", amount: 4 }, { type: "sub", name: "죽은뇌산호블록", amount: 2 }] },

  "영생의 아쿠티스": { id: "t3_1star_powder", tier: 1, baseValue: 5159, ingredients: [{ type: "item", name: "물결 수호의 핵", amount: 1 }, { type: "item", name: "질서 파괴의 핵", amount: 1 }, { type: "item", name: "활력 붕괴의 핵", amount: 1 }] },
  "크라켄의 광란체": { id: "t3_1star_coin", tier: 1, baseValue: 5234, ingredients: [{ type: "item", name: "질서 파괴의 핵", amount: 1 }, { type: "item", name: "활력 붕괴의 핵", amount: 1 }, { type: "item", name: "파동 오염의 핵", amount: 1 }] },
  "리바이던의 깃털": { id: "t3_1star_feather", tier: 1, baseValue: 5393, ingredients: [{ type: "item", name: "침식 방어의 핵", amount: 1 }, { type: "item", name: "파동 오염의 핵", amount: 1 }, { type: "item", name: "물결 수호의 핵", amount: 1 }] },

  "해구의 파동 코어": { id: "t3_2star_core", tier: 2, baseValue: 11131, ingredients: [{ type: "item", name: "활기 보존의 결정", amount: 1 }, { type: "item", name: "파도 침식의 결정", amount: 1 }, { type: "item", name: "격류 재생의 결정", amount: 1 }] },
  "침묵의 심해 비약": { id: "t3_2star_fluid", tier: 2, baseValue: 11242, ingredients: [{ type: "item", name: "파도 침식의 결정", amount: 1 }, { type: "item", name: "격류 재생의 결정", amount: 1 }, { type: "item", name: "맹독 혼란의 결정", amount: 1 }] },
  "청해룡의 날개": { id: "t3_2star_wing", tier: 2, baseValue: 11399, ingredients: [{ type: "item", name: "방어 오염의 결정", amount: 1 }, { type: "item", name: "맹독 혼란의 결정", amount: 1 }, { type: "item", name: "활기 보존의 결정", amount: 1 }] },

  "아쿠아 펄스 파편": { id: "t3_3star_shard", tier: 3, baseValue: 21833, ingredients: [{ type: "item", name: "불멸 재생의 영약", amount: 1 }, { type: "item", name: "파동 장벽의 영약", amount: 1 }, { type: "item", name: "맹독 파동의 영약", amount: 1 }] },
  "나우틸러스의 손": { id: "t3_3star_hand", tier: 3, baseValue: 22088, ingredients: [{ type: "item", name: "파동 장벽의 영약", amount: 1 }, { type: "item", name: "생명 광란의 영약", amount: 1 }, { type: "item", name: "불멸 재생의 영약", amount: 1 }] },
  "무저의 척추": { id: "t3_3star_spine", tier: 3, baseValue: 22227, ingredients: [{ type: "item", name: "타락 침식의 영약", amount: 1 }, { type: "item", name: "맹독 파동의 영약", amount: 1 }, { type: "item", name: "생명 광란의 영약", amount: 1 }] },

  "추출된 희석액": { id: "t3_0star_tonic", tier: 0, baseValue: 18444, ingredients: [{ type: "item", name: "침식 방어의 핵", amount: 3 }, { type: "item", name: "방어 오염의 결정", amount: 2 }, { type: "item", name: "타락 침식의 영약", amount: 1 }] },
};

// ── 2. 메타데이터 및 사전 연산 Export ──────────────────────────────────────────

export const ITEM_METADATA = Object.entries(MASTER_DATA).reduce((acc, [name, def]) => {
  acc[name as CraftingItemName] = { id: def.id, tier: def.tier };
  return acc;
}, {} as Record<string, { id: string, tier: RecipeTier }>);

export const ITEM_DIRECT_RECIPE = Object.entries(MASTER_DATA).reduce((acc, [name, def]) => {
  acc[name as CraftingItemName] = def.ingredients;
  return acc;
}, {} as Record<string, Component[]>);


export const RECIPE_STEPS: Record<string, { level2: Record<string, number>, level1: Record<string, number> }> = {};

for (const [name, def] of Object.entries(MASTER_DATA)) {
  if (def.baseValue !== undefined) {
    const l2: Record<string, number> = {};
    const l1: Record<string, number> = {};
    for (const ing of def.ingredients) {
      if (ing.type === "item") {
        l2[ing.name] = ing.amount;
        const subDef = MASTER_DATA[ing.name];
        if (subDef) {
          for (const subIng of subDef.ingredients) {
            if (subIng.type === "item") {
              l1[subIng.name] = (l1[subIng.name] || 0) + subIng.amount * ing.amount;
            }
          }
        }
      }
    }
    RECIPE_STEPS[def.id] = { level2: l2, level1: l1 };
  }
}

function calculateTotalMaterials(itemName: CraftingItemName, multiplier: number = 1) {
  const reqMap: Record<string, number> = {};
  const subsMap: Partial<Record<SubMaterial, number>> = {};

  function recurse(name: CraftingItemName, count: number) {
    const def = MASTER_DATA[name];
    if (!def) throw new Error(`[fisher.ts] 치명적 에러: '${name}' 조합법이 MASTER_DATA에 없습니다!`);
    const yieldAmount = def.produces || 1;
    const actualCount = count / yieldAmount;

    for (const ing of def.ingredients) {
      const totalAmount = ing.amount * actualCount;
      if (ing.type === "seafood") {
        const key = `${ing.name}${ing.star}`;
        reqMap[key] = (reqMap[key] || 0) + totalAmount;
      } else if (ing.type === "sub") {
        subsMap[ing.name] = (subsMap[ing.name] || 0) + totalAmount;
      } else if (ing.type === "item") {
        recurse(ing.name, totalAmount);
      }
    }
  }
  recurse(itemName, multiplier);
  const reqArray: IngredientRequirement[] = Object.entries(reqMap).map(([key, amount]) => ({
    seafood: key.slice(0, -1) as SeafoodType,
    star: parseInt(key.slice(-1)) as StarLevel,
    amount
  }));
  return { req: reqArray, subs: subsMap };
}

export const ITEM_SEAFOOD_MAP: Partial<Record<string, SeafoodType>> = {};
for (const [name, def] of Object.entries(MASTER_DATA)) {
  const seafoodIng = def.ingredients.find(i => i.type === "seafood");
  if (seafoodIng && seafoodIng.type === "seafood") {
    ITEM_SEAFOOD_MAP[name] = seafoodIng.name;
  }
}

export const RECIPES: Recipe[] = (Object.entries(MASTER_DATA) as [CraftingItemName, CraftingDefinition][])
  .filter(([_, def]) => def.baseValue !== undefined)
  .map(([name, def]) => {
    const { req, subs } = calculateTotalMaterials(name);
    return { id: def.id, name, tier: def.tier, baseValue: def.baseValue!, req, subs };
  });

export type IntermediateItem = {
  name: CraftingItemName;
  id: string;
  tier: RecipeTier;
  produces: number;
  ingredients: Component[];
};

export const INTERMEDIATE_ITEMS: IntermediateItem[] = (Object.entries(MASTER_DATA) as [CraftingItemName, CraftingDefinition][])
  .filter(([_, def]) => def.baseValue === undefined)
  .map(([name, def]) => ({
    name,
    id: def.id,
    tier: def.tier,
    produces: def.produces ?? 1,
    ingredients: def.ingredients,
  }));

// 부재료 기본 시세
export const DEFAULT_SUB_PRICES: Partial<Record<SubMaterial, number>> = {
  "점토": 5312,
  "모래": 5568,
  "흙": 1280,
  "자갈": 5888,
  "화강암": 5504,
  "깐새우": 13184,
  "도미회": 15872,
  "청어회": 12032,
  "금붕어회": 15616,
  "농어회": 8704,
  "참나무잎": 4800,
  "가문비나무잎": 4288,
  "자작나무잎": 4864,
  "벚나무잎": 5248,
  "짙은참나무잎": 5888,
  "해초": 8704,
  "켈프 더미": 7744,
  "철주괴": 13312,
  "금주괴": 6208,
  "다이아몬드": 27456,
  "레드스톤블록": 9920,
  "청금석블록": 45312,
  "불우렁쉥이": 8960,
  "유리병": 9024,
  "네더랙": 832,
  "마그마블록": 9856,
  "영혼흙": 5440,
  "진홍빛자루": 8192,
  "뒤틀린자루": 18112,
  "발광열매": 1280,
  "죽은관산호블록": 14208,
  "죽은사방산호블록": 16320,
  "죽은거품산호블록": 17920,
  "죽은불산호블록": 13184,
  "죽은뇌산호블록": 17728,
};