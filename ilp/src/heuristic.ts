import {
  SEAFOOD_TYPES,
  RECIPES,
  MASTER_DATA,
  type CraftingItemName,
} from "./data/fisher";

export type CalculationResult = {
  craftResults: Record<string, number>;
  craftRevenues: Record<string, number>;
  usedSubs: Record<string, number>;
  totalRevenue: number;
  totalCost: number;
  netProfit: number;
  leftovers: Record<string, number>;
  leftoverIntermediates: Record<string, number>;
  shadowValue: number;
  tierRevenues: Record<number, number>;
  alchemyBonusRevenue: number;
  alchemyLevel?: number;
  calculatedAt: Date;
};

export interface CalcInput {
  inventory: Record<string, number>;
  prices: Record<string, number>;
  extractMode: "all" | "exclude" | "only";
  intermediateInventory: Record<string, number>;
  alchemyBonus: number;
  alchemyLevel?: number;
}

// ── Module-level constants ─────────────────────────────────────────────────

// RES_INDEX: "굴1" → 0 … "성게3" → 14  (star 1: 0–4, star 2: 5–9, star 3: 10–14)
const RES_INDEX: Record<string, number> = {};
let _ri = 0;
[1, 2, 3].forEach(star => SEAFOOD_TYPES.forEach(type => { RES_INDEX[`${type}${star}`] = _ri++; }));

const INDEX_TO_KEY: string[] = Object.entries(RES_INDEX)
  .reduce<string[]>((arr, [k, v]) => { arr[v] = k; return arr; }, new Array(15));

// 각 seafood 슬롯(굴1 등) → 그 어패류를 재료로 쓰는 T1 아이템 매핑
// (레시피 상 seafood는 T1을 통해서만 소비되므로 1:1)
const SEAFOOD_TO_T1: Record<string, CraftingItemName> = {};
for (const name of Object.keys(MASTER_DATA) as CraftingItemName[]) {
  const def = MASTER_DATA[name];
  const seafoodIng = def.ingredients.find(ing => ing.type === "seafood");
  if (seafoodIng?.type === "seafood") {
    SEAFOOD_TO_T1[`${seafoodIng.name}${seafoodIng.star}`] = name;
  }
}

// 1/2성 seafood is produced in pairs (produces: 2) so sub usage rounds up to even
const SUB_MAP: Record<string, { name: string; ratio: number }[]> = {
  "굴1": [{ name: "점토", ratio: 1 }],
  "소라1": [{ name: "모래", ratio: 2 }],
  "문어1": [{ name: "흙", ratio: 4 }],
  "미역1": [{ name: "자갈", ratio: 2 }],
  "성게1": [{ name: "화강암", ratio: 1 }],
  "굴2": [{ name: "해초", ratio: 3 }, { name: "참나무잎", ratio: 3 }],
  "소라2": [{ name: "해초", ratio: 3 }, { name: "가문비나무잎", ratio: 3 }],
  "문어2": [{ name: "해초", ratio: 3 }, { name: "자작나무잎", ratio: 3 }],
  "미역2": [{ name: "해초", ratio: 3 }, { name: "벚나무잎", ratio: 3 }],
  "성게2": [{ name: "해초", ratio: 3 }, { name: "짙은참나무잎", ratio: 3 }],
};

// 1/2성 seafood must be consumed in multiples of 2 (pairs); 3성 exact
const seaCost = (needed: number, idx: number) =>
  idx >= 10 ? needed : Math.ceil(needed / 2) * 2;

function getCombinations<T>(arr: T[], k: number): T[][] {
  if (k === 0) return [[]];
  if (arr.length < k) return [];
  const [first, ...rest] = arr;
  return [
    ...getCombinations(rest, k - 1).map(c => [first, ...c]),
    ...getCombinations(rest, k),
  ];
}

// ── Main function ──────────────────────────────────────────────────────────

export function calculateSeafoodProfit(input: CalcInput): CalculationResult {
  const { prices, extractMode, intermediateInventory, alchemyBonus } = input;

  const seafoodFromIntermediates = convertIntermediatesToSeafood(intermediateInventory);
  const inventory = { ...input.inventory };
  SEAFOOD_TYPES.forEach(type => {
    [1, 2].forEach(star => {
      const key = `${type}${star}`;
      const raw = inventory[key] || 0;
      inventory[key] = Math.floor(raw / 2) * 2;
    });
  });
  for (const [key, amount] of Object.entries(seafoodFromIntermediates)) {
    inventory[key] = (inventory[key] ?? 0) + amount;
  }

  // Available seafood pool (1/2성 floored to even — only pairs usable)
  const availablePool = new Array(15).fill(0);
  SEAFOOD_TYPES.forEach(type => {
    [1, 2, 3].forEach(star => {
      const raw = inventory[`${type}${star}`] || 0;
      availablePool[RES_INDEX[`${type}${star}`]] = star === 3 ? raw : Math.floor(raw / 2) * 2;
    });
  });

  const filteredRecipes =
    extractMode === "exclude" ? RECIPES.filter(r => r.tier !== 0) :
      extractMode === "only" ? RECIPES.filter(r => r.tier === 0) :
        RECIPES;

  const adjValue = (r: (typeof RECIPES)[number]) => Math.floor(r.baseValue * (1 + alchemyBonus));

  // Filter to recipes with positive margin
  const validRecipes: typeof RECIPES = [];
  const reqMatrix: number[][] = [];
  const marginalProfits: number[] = [];

  for (const r of filteredRecipes) {
    const subCost = Object.entries(r.subs).reduce((s, [n, q]) => s + (prices[n] || 0) * q, 0);
    if (adjValue(r) - subCost <= 0) continue;
    const req = new Array(15).fill(0);
    r.req.forEach(({ seafood, star, amount }) => { req[RES_INDEX[`${seafood}${star}`]] = amount; });
    validRecipes.push(r);
    reqMatrix.push(req);
    marginalProfits.push(adjValue(r) - subCost);
  }

  const N = validRecipes.length;
  let bestState = new Array(N).fill(0);
  let bestScore = -1;

  if (N > 0) {
    const recipeIdxMap = new Map(validRecipes.map((r, i) => [r.id, i]));

    const det2x2 = (m: number[][]) => m[0][0] * m[1][1] - m[0][1] * m[1][0];
    const det3x3 = (m: number[][]) =>
      m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
      m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
      m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);

    const replaceCol = (M: number[][], col: number, b: number[]) =>
      M.map((row, i) => row.map((v, j) => j === col ? b[i] : v));

    // Cramer's rule for up to 3 items within one star tier
    const solveTierExact = (items: typeof validRecipes, pool: number[], star: number) => {
      const n = items.length;
      if (n === 0) return null;

      const sfIdx = SEAFOOD_TYPES.map(type => RES_INDEX[`${type}${star}`]);
      const stock = sfIdx.map(i => pool[i]);
      const rIdxArr = items.map(item => recipeIdxMap.get(item.id)!);
      const A = rIdxArr.map(rIdx => sfIdx.map(si => Math.ceil(reqMatrix[rIdx][si])));

      const activeSF = sfIdx
        .map((_, si) => ({ si, stock: stock[si], total: A.reduce((s, row) => s + row[si], 0) }))
        .filter(x => x.total > 0 && x.stock > 0);
      if (activeSF.length < n) return null;

      let bestSol: number[] | null = null;
      let bestRev = -1;

      for (const chosen of getCombinations(activeSF, n)) {
        const Asq = chosen.map(({ si }) => A.map(row => row[si]));
        const bVec = chosen.map(({ stock }) => stock);
        const detFn = n === 1 ? (m: number[][]) => m[0][0] : n === 2 ? det2x2 : n === 3 ? det3x3 : null;
        if (!detFn) continue;
        const D = detFn(Asq);
        if (Math.abs(D) < 0.001) continue;

        const sol = Array.from({ length: n }, (_, i) =>
          Math.max(0, Math.floor(detFn(replaceCol(Asq, i, bVec)) / D))
        );

        // Reduce over-allocations caused by parity rounding
        for (let iter = 0; iter < 30; iter++) {
          let worstSi = -1, maxOver = 0;
          for (let si = 0; si < 5; si++) {
            const used = A.reduce((s, row, i) => s + row[si] * sol[i], 0);
            const over = (star === 3 ? used : Math.ceil(used / 2) * 2) - stock[si];
            if (over > maxOver) { maxOver = over; worstSi = si; }
          }
          if (worstSi < 0) break;
          let worstR = -1, maxA = 0;
          for (let i = 0; i < n; i++) {
            if (A[i][worstSi] > maxA && sol[i] > 0) { maxA = A[i][worstSi]; worstR = i; }
          }
          if (worstR < 0) break;
          sol[worstR] = Math.max(0, sol[worstR] - Math.ceil(maxOver / maxA));
        }

        const feasible = Array.from({ length: 5 }, (_, si) => {
          const used = A.reduce((s, row, i) => s + row[si] * sol[i], 0);
          return (star === 3 ? used : Math.ceil(used / 2) * 2) <= stock[si];
        }).every(Boolean);
        if (!feasible) continue;

        const rev = sol.reduce((s, c, i) => s + c * marginalProfits[rIdxArr[i]], 0);
        if (rev > bestRev) { bestRev = rev; bestSol = [...sol]; }
      }
      return bestSol;
    };

    // Tonic (tier 0) sweep: try every tonic count from 0 to max feasible
    const tonicIdx = validRecipes.findIndex(r => r.tier === 0);
    const nonZeroRecipes = validRecipes.filter(r => r.tier !== 0);

    let maxTonic = 0;
    if (tonicIdx >= 0) {
      const req = reqMatrix[tonicIdx];
      let limit = Infinity;
      for (let k = 0; k < 15; k++) {
        if (req[k] > 0) limit = Math.min(limit, Math.floor(availablePool[k] / req[k]));
      }
      maxTonic = isFinite(limit) ? limit : 0;
    }

    const maxTonicFinal = extractMode === "exclude" ? 0 : maxTonic;

    for (let tonicCount = 0; tonicCount <= maxTonicFinal; tonicCount++) {
      const pool = [...availablePool];
      const state = new Array(N).fill(0);
      let feasible = true;

      if (tonicCount > 0) {
        state[tonicIdx] = tonicCount;
        for (let k = 0; k < 15; k++) {
          pool[k] -= seaCost(tonicCount * reqMatrix[tonicIdx][k], k);
          if (pool[k] < 0) { feasible = false; break; }
        }
      }
      if (!feasible) break;

      if (extractMode !== "only") {
        [3, 2, 1].forEach(tier => {
          const tierItems = nonZeroRecipes
            .filter(r => r.tier === tier)
            .sort((a, b) =>
              marginalProfits[recipeIdxMap.get(b.id)!] - marginalProfits[recipeIdxMap.get(a.id)!]
            );

          // Cramer exact solution
          const sol = solveTierExact(tierItems, pool, tier);
          if (sol) {
            sol.forEach((count, i) => {
              const rIdx = recipeIdxMap.get(tierItems[i].id)!;
              state[rIdx] = count;
              for (let k = 0; k < 15; k++) pool[k] -= seaCost(count * reqMatrix[rIdx][k], k);
            });
          }

          // Greedy fill on remaining pool
          tierItems.forEach(item => {
            const rIdx = recipeIdxMap.get(item.id)!;
            const req = reqMatrix[rIdx];
            let safeAdd = 0;
            for (let step = 1; ; step++) {
              let fits = true;
              for (let k = 0; k < 15; k++) {
                if (req[k] === 0) continue;
                const delta = seaCost((state[rIdx] + step) * req[k], k)
                  - seaCost(state[rIdx] * req[k], k);
                if (delta > pool[k]) { fits = false; break; }
              }
              if (!fits) break;
              safeAdd = step;
            }
            if (safeAdd > 0) {
              for (let k = 0; k < 15; k++) {
                if (req[k] === 0) continue;
                const delta = seaCost((state[rIdx] + safeAdd) * req[k], k)
                  - seaCost(state[rIdx] * req[k], k);
                pool[k] -= delta;
              }
              state[rIdx] += safeAdd;
            }
          });
        });
      }

      const score = state.reduce((s, c, i) => s + c * marginalProfits[i], 0);
      if (score > bestScore) { bestScore = score; bestState = [...state]; }
    }
  }

  // ── Result accounting ──────────────────────────────────────────────────

  const craftResults: Record<string, number> = {};
  const craftRevenues: Record<string, number> = {};
  const usedSubs: Record<string, number> = {};
  const tierRevenues: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
  let totalGross = 0, totalCost = 0, totalNet = 0, totalAlchemyBonus = 0;
  const finalPool = [...availablePool];

  for (let i = 0; i < N; i++) {
    const count = bestState[i];
    if (count <= 0) continue;
    const r = validRecipes[i];
    const adjV = adjValue(r);

    craftResults[r.id] = count;
    craftRevenues[r.id] = count * adjV;
    tierRevenues[r.tier] = (tierRevenues[r.tier] || 0) + count * adjV;
    totalGross += count * adjV;
    totalAlchemyBonus += count * (adjV - r.baseValue);

    let cCost = 0;
    Object.entries(r.subs).forEach(([sName, qty]) => {
      usedSubs[sName] = (usedSubs[sName] || 0) + qty * count;
      cCost += (prices[sName] || 0) * qty * count;
    });

    for (let k = 0; k < 15; k++) {
      const actual = seaCost(count * reqMatrix[i][k], k);
      finalPool[k] -= actual;

      // 1/2성 parity rounding generates extra sub materials
      if (k < 10) {
        const extra = actual - count * reqMatrix[i][k];
        if (extra > 0) {
          SUB_MAP[INDEX_TO_KEY[k]]?.forEach(sub => {
            const amt = extra * sub.ratio;
            usedSubs[sub.name] = (usedSubs[sub.name] || 0) + amt;
            cCost += (prices[sub.name] || 0) * amt;
          });
        }
      }
    }

    totalCost += cCost;
    totalNet += count * adjV - cCost;
  }

  // 완성품 제작에 필요한 중간재료 수량 계산
  const intermediateNeeds: Record<string, number> = {};
  const calcNeeds = (itemName: string, count: number) => {
    const def = MASTER_DATA[itemName as CraftingItemName];
    if (!def) return;
    def.ingredients.forEach(ing => {
      if (ing.type === "item") {
        intermediateNeeds[ing.name] = (intermediateNeeds[ing.name] || 0) + ing.amount * count;
        calcNeeds(ing.name, ing.amount * count);
      }
    });
  };
  Object.entries(craftResults).forEach(([id, count]) => {
    const recipe = validRecipes.find(r => r.id === id);
    if (recipe && count > 0) calcNeeds(recipe.name, count);
  });

  // T2 아이템 판별: ingredients에 seafood 타입이 없으면 T2 (핵/결정/영약/T3 완성품)
  const isT2Item = (itemName: string) => {
    const def = MASTER_DATA[itemName as CraftingItemName];
    return !!def && def.ingredients.every(ing => ing.type !== "seafood");
  };

  // 재귀에서 이미 처리된 절감량 추적
  const processedAmounts: Record<string, number> = {};

  // 보유 중간재료 절약분 반영 (부재료 비용 차감)
  const applyIntermediateSavings = (itemName: string, savedAmount: number) => {
    const def = MASTER_DATA[itemName as CraftingItemName];
    if (!def) return;
    const produces = def.produces ?? 1;
    const batches = savedAmount / produces;
    def.ingredients.forEach(ing => {
      if (ing.type === "sub") {
        const amt = ing.amount * batches;
        usedSubs[ing.name] = Math.max(0, (usedSubs[ing.name] || 0) - amt);
        totalCost -= (prices[ing.name] || 0) * amt;
        totalNet += (prices[ing.name] || 0) * amt;
      } else if (ing.type === "item") {
        const saved = ing.amount * batches;
        intermediateNeeds[ing.name] = Math.max(0, (intermediateNeeds[ing.name] || 0) - saved);
        processedAmounts[ing.name] = (processedAmounts[ing.name] || 0) + saved;
        applyIntermediateSavings(ing.name, saved);
      }
    });
  };
  Object.entries(intermediateInventory)
    .filter(([, have]) => have > 0)
    // T2 아이템 우선 처리 → 같은 성급 내 T1보다 먼저 재귀 절감을 등록
    .sort(([a], [b]) => {
      const aIsT2 = isT2Item(a) ? 0 : 1;
      const bIsT2 = isT2Item(b) ? 0 : 1;
      if (aIsT2 !== bIsT2) return aIsT2 - bIsT2;
      return (MASTER_DATA[b as CraftingItemName]?.tier ?? 0) - (MASTER_DATA[a as CraftingItemName]?.tier ?? 0);
    })
    .forEach(([name, have]) => {
      const needed = intermediateNeeds[name];
      if (!needed || needed <= 0) return;
      // 재귀로 이미 처리된 양을 제외한 나머지만 처리
      const remaining = Math.max(0, Math.min(have, needed) - (processedAmounts[name] || 0));
      if (remaining <= 0) return;
      applyIntermediateSavings(name, remaining);
    });

  // ── 잉여 어패류 계산 (하이브리드: 재료 트리 우선, pool fallback) ──
  // 배경: pool 기반 min(raw, finalPool)은 combined-floor 유실과 aggregate 파리티 왜곡을
  //   raw 소비로 잘못 귀속시켜, T1 존재 시 raw 잉여를 최대 -2까지 과소 보고함.
  // 트리 기반: 각 T1의 부족분 → 배치 생산량 → 실제 소비되는 raw 어패류를 역산.
  // Fallback: intermediateNeeds 계산에 대응 T1이 존재하지 않는 슬롯은 기존 pool로직 사용.
  const leftovers: Record<string, number> = {};
  [1, 2, 3].forEach(star => {
    SEAFOOD_TYPES.forEach(type => {
      const key = `${type}${star}`;
      const slotIdx = RES_INDEX[key];
      const userRaw = input.inventory[key] || 0;
      const remainder = star !== 3 ? userRaw % 2 : 0;
      const rawAvailable = star !== 3 ? Math.floor(userRaw / 2) * 2 : userRaw;

      const t1Name = SEAFOOD_TO_T1[key];
      const def = t1Name ? MASTER_DATA[t1Name] : null;
      const seafoodIng = def?.ingredients.find(ing => ing.type === "seafood");

      let rawLeftover: number;
      if (t1Name && def && seafoodIng?.type === "seafood") {
        // 트리 기반
        const produces = def.produces ?? 1;
        const needed = intermediateNeeds[t1Name] || 0;
        const have = intermediateInventory[t1Name] || 0;
        const extraToProduce = Math.max(0, needed - have);
        const extraBatches = Math.ceil(extraToProduce / produces);
        const rawUsedForT1 = extraBatches * seafoodIng.amount;
        rawLeftover = Math.max(0, rawAvailable - rawUsedForT1);
      } else {
        // Pool 기반 fallback (레시피 구조상 정상 케이스에서는 도달하지 않음)
        rawLeftover = Math.min(rawAvailable, finalPool[slotIdx]);
      }

      const total = rawLeftover + remainder;
      if (total > 0) leftovers[key] = total;
    });
  });

  // 배치 생산 잉여 + 보유 초과분 계산
  const leftoverIntermediates: Record<string, number> = {};
  Object.entries(intermediateNeeds).forEach(([name, needed]) => {
    const def = MASTER_DATA[name as CraftingItemName];
    if (!def) return;
    const produces = def.produces ?? 1;
    const have = intermediateInventory[name] || 0;
    const actual = Math.max(0, needed - have);
    if (produces > 1) {
      const leftover = have + Math.ceil(actual / produces) * produces - needed;
      if (leftover > 0) leftoverIntermediates[name] = leftover;
    } else if (have > needed) {
      leftoverIntermediates[name] = have - needed;
    }
  });
  // 계산에 전혀 쓰이지 않은 보유 T1/T2도 잉여로 포함
  Object.entries(intermediateInventory).forEach(([name, have]) => {
    if (have > 0 && !(name in intermediateNeeds)) {
      leftoverIntermediates[name] = have;
    }
  });

  return {
    craftResults,
    craftRevenues,
    usedSubs,
    totalRevenue: totalGross,
    totalCost,
    netProfit: totalNet,
    leftovers,
    leftoverIntermediates,
    shadowValue: 0,
    tierRevenues,
    alchemyBonusRevenue: totalAlchemyBonus,
    alchemyLevel: input.alchemyLevel,
    calculatedAt: new Date(),
  };
}

export type PlanEvaluation = {
  result: Omit<CalculationResult, "shadowValue" | "alchemyLevel" | "calculatedAt">;
  feasible: boolean;
};

const RECIPE_BY_ID = new Map(RECIPES.map(r => [r.id, r]));

const _usesSeafood = (name: CraftingItemName) => MASTER_DATA[name].ingredients.some(ing => ing.type === "seafood");
const INTERMEDIATE_ORDER = (Object.keys(MASTER_DATA) as CraftingItemName[])
  .filter(name => MASTER_DATA[name].baseValue === undefined)
  .sort((a, b) => Number(_usesSeafood(a)) - Number(_usesSeafood(b)));

export function simulatePlan(input: CalcInput, craftResults: Record<string, number>): PlanEvaluation {
  const { inventory, prices, intermediateInventory, alchemyBonus } = input;
  const plan: Record<string, number> = {};
  const craftRevenues: Record<string, number> = {};
  const usedSubs: Record<string, number> = {};
  const tierRevenues: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
  const need: Record<string, number> = {};
  const seafoodUsed: Record<string, number> = {};
  let totalRevenue = 0, alchemyBonusRevenue = 0;

  const consume = (name: CraftingItemName, batches: number) => {
    for (const ing of MASTER_DATA[name].ingredients) {
      const amount = ing.amount * batches;
      if (ing.type === "item") need[ing.name] = (need[ing.name] || 0) + amount;
      else if (ing.type === "sub") usedSubs[ing.name] = (usedSubs[ing.name] || 0) + amount;
      else seafoodUsed[`${ing.name}${ing.star}`] = (seafoodUsed[`${ing.name}${ing.star}`] || 0) + amount;
    }
  };

  for (const [id, count] of Object.entries(craftResults)) {
    const r = RECIPE_BY_ID.get(id);
    if (!r || count <= 0) continue;
    const adjV = Math.floor(r.baseValue * (1 + alchemyBonus));
    plan[id] = count;
    craftRevenues[id] = count * adjV;
    tierRevenues[r.tier] += count * adjV;
    totalRevenue += count * adjV;
    alchemyBonusRevenue += count * (adjV - r.baseValue);
    consume(r.name as CraftingItemName, count);
  }

  const leftoverIntermediates: Record<string, number> = {};
  for (const name of INTERMEDIATE_ORDER) {
    const produces = MASTER_DATA[name].produces ?? 1;
    const have = intermediateInventory[name] || 0;
    const needed = need[name] || 0;
    const batches = Math.ceil(Math.max(0, needed - have) / produces);
    if (batches > 0) consume(name, batches);
    const leftover = have + batches * produces - needed;
    if (leftover > 0) leftoverIntermediates[name] = leftover;
  }

  const totalCost = Object.entries(usedSubs).reduce((s, [name, qty]) => s + (prices[name] || 0) * qty, 0);

  let feasible = true;
  const leftovers: Record<string, number> = {};
  [1, 2, 3].forEach(star => {
    SEAFOOD_TYPES.forEach(type => {
      const key = `${type}${star}`;
      const left = (inventory[key] || 0) - (seafoodUsed[key] || 0);
      if (left < 0) feasible = false;
      else if (left > 0) leftovers[key] = left;
    });
  });

  return {
    result: {
      craftResults: plan,
      craftRevenues,
      usedSubs,
      totalRevenue,
      totalCost,
      netProfit: totalRevenue - totalCost,
      leftovers,
      leftoverIntermediates,
      tierRevenues,
      alchemyBonusRevenue,
    },
    feasible,
  };
}

// 중간재료를 기반 어패류로 역산 (부재료는 이미 소모됨으로 간주, 어패류만 환산)
export function convertIntermediatesToSeafood(
  intermediateInventory: Record<string, number>
): Record<string, number> {
  const seafoodGain: Record<string, number> = {};

  function traceSeafood(itemName: string, quantity: number) {
    const def = MASTER_DATA[itemName as CraftingItemName];
    if (!def) return;
    const produces = def.produces ?? 1;
    for (const ing of def.ingredients) {
      if (ing.type === "seafood") {
        const key = `${ing.name}${ing.star}`;
        seafoodGain[key] = (seafoodGain[key] ?? 0) + (quantity * ing.amount) / produces;
      } else if (ing.type === "item") {
        traceSeafood(ing.name, (quantity * ing.amount) / produces);
      }
    }
  }

  for (const [name, qty] of Object.entries(intermediateInventory)) {
    if (qty > 0) traceSeafood(name, qty);
  }

  return Object.fromEntries(
    Object.entries(seafoodGain)
      .map(([k, v]) => [k, Math.floor(v)])
      .filter(([, v]) => (v as number) > 0)
  );
}
