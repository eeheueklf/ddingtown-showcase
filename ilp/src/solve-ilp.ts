import solver from "javascript-lp-solver";
import { MASTER_DATA, RECIPES, type CraftingItemName } from "./data/fisher";

export interface IlpInput {
  inventory: Record<string, number>;
  prices: Record<string, number>;
  extractMode: "all" | "exclude" | "only";
  intermediateInventory: Record<string, number>;
  alchemyBonus: number;
}

export interface IlpResult {
  craftResults: Record<string, number>;
  maxSeafoodPlan: Record<string, number>;
  seafoodOptimal: boolean;
  objective: number;
  timedOut: boolean;
}

const ITEM_NAMES = Object.keys(MASTER_DATA) as CraftingItemName[];

// 완성품 1개에 들어가는 어패류 총량 (중간재 경유분 포함)
export const PRODUCT_SEAFOOD: Record<string, number> = Object.fromEntries(
  RECIPES.map(r => [r.name, r.req.reduce((s, q) => s + q.amount, 0)])
);

const batchSubCost = (name: CraftingItemName, prices: Record<string, number>) =>
  MASTER_DATA[name].ingredients.reduce(
    (s, ing) => (ing.type === "sub" ? s + (prices[ing.name] || 0) * ing.amount : s),
    0,
  );

// javascript-lp-solver는 Solve() 호출 시 constraints/variables 객체를 직접 변이(mutate)한다.
// 따라서 동일 객체로 두 번 solve를 호출하면 두 번째 결과가 오염된다 → 단일 solve만 사용.
export function solveSeafoodIlp(input: IlpInput, timeBudgetMs: number): IlpResult {
  const { inventory, prices, extractMode, intermediateInventory, alchemyBonus } = input;

  const variables: Record<string, Record<string, number>> = {};
  const constraints: Record<string, { min?: number; max?: number }> = {};
  const ints: Record<string, 1> = {};
  let hasProduct = false;

  for (const name of ITEM_NAMES) {
    const def = MASTER_DATA[name];
    const isProduct = def.baseValue !== undefined;
    if (isProduct && extractMode === "exclude" && def.tier === 0) continue;
    if (isProduct && extractMode === "only" && def.tier !== 0) continue;

    const coeffs: Record<string, number> = { profit: -batchSubCost(name, prices) };
    if (isProduct) {
      coeffs.profit += Math.floor(def.baseValue! * (1 + alchemyBonus));
      ints[name] = 1;
      hasProduct = true;
    } else {
      coeffs[`bal_${name}`] = def.produces ?? 1;
      constraints[`bal_${name}`] = { min: -(intermediateInventory[name] || 0) };
      if (coeffs.profit < 0) ints[name] = 1;
    }

    for (const ing of def.ingredients) {
      if (ing.type === "item") {
        coeffs[`bal_${ing.name}`] = (coeffs[`bal_${ing.name}`] || 0) - ing.amount;
      } else if (ing.type === "seafood") {
        const key = `${ing.name}${ing.star}`;
        coeffs[`sea_${key}`] = ing.amount;
        constraints[`sea_${key}`] = { max: Math.floor((inventory[key] || 0) / ing.amount) * ing.amount };
      }
    }
    variables[name] = coeffs;
  }

  if (!hasProduct) return { craftResults: {}, maxSeafoodPlan: {}, seafoodOptimal: true, objective: 0, timedOut: false };

  const startedAt = Date.now();
  const sol = solver.Solve({
    optimize: "profit",
    opType: "max",
    constraints,
    variables,
    ints,
    options: { timeout: timeBudgetMs, tolerance: 0 },
  }) as Record<string, number | boolean | undefined>;
  const elapsed = Date.now() - startedAt;
  const timedOut = elapsed >= timeBudgetMs || !sol.feasible;
  const craftResults = toCraftResults(sol);

  return {
    craftResults,
    maxSeafoodPlan: craftResults,
    seafoodOptimal: true,
    objective: sol.feasible ? Math.round((sol.result as number) || 0) : 0,
    timedOut,
  };
}

function toCraftResults(sol: Record<string, number | boolean | undefined>): Record<string, number> {
  const craftResults: Record<string, number> = {};
  for (const name of ITEM_NAMES) {
    const def = MASTER_DATA[name];
    const value = sol[name];
    if (def.baseValue === undefined || typeof value !== "number") continue;
    const count = Math.round(value);
    if (count > 0) craftResults[def.id] = count;
  }
  return craftResults;
}
