import { SEAFOOD_TYPES, SUB_MATERIALS, DEFAULT_SUB_PRICES, INTERMEDIATE_ITEMS } from "../src/data/fisher";
import { FISHER_SKILL_DATA } from "../src/data/fisher_info";
import type { CalcInput } from "../src/heuristic";

export type Rng = () => number;

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SEAFOOD_KEYS = [1, 2, 3].flatMap(star => SEAFOOD_TYPES.map(type => `${type}${star}`));

export function makeInventory(total: number, rng: Rng): Record<string, number> {
  const weights = SEAFOOD_KEYS.map(() => 0.2 + rng());
  const sum = weights.reduce((s, w) => s + w, 0);
  return Object.fromEntries(SEAFOOD_KEYS.map((k, i) => [k, Math.round((total * weights[i]) / sum)]));
}

// 미선택 부재료는 시세 0 (훅의 filteredPrices와 동일한 의미)
export function makePrices(buyRatio: number, rng: Rng): Record<string, number> {
  return Object.fromEntries(
    SUB_MATERIALS.map(sub => [sub, rng() < buyRatio ? DEFAULT_SUB_PRICES[sub] ?? 0 : 0])
  );
}

export function randomAlchemyBonus(rng: Rng): number {
  const levels = FISHER_SKILL_DATA.ALCHEMY_PRICE;
  const lv = Math.floor(rng() * (levels.length + 1));
  return lv === 0 ? 0 : levels[lv - 1].effect / 100;
}

export function makeScaleInput(total: number, extractMode: CalcInput["extractMode"], seed = 42): CalcInput {
  const rng = mulberry32(seed);
  return {
    inventory: makeInventory(total, rng),
    prices: {},
    extractMode,
    intermediateInventory: {},
    alchemyBonus: 0,
  };
}

// 예상 대규모 재고: 1성 각 34560, 2성 각 17280, 3성 각 6912
const LARGE_PER_STAR: Record<string, number> = { "1": 34560, "2": 17280, "3": 6912 };

export function makeLargeInput(extractMode: CalcInput["extractMode"], jitter = 0, seed = 42): CalcInput {
  const rng = mulberry32(seed);
  return {
    inventory: Object.fromEntries(SEAFOOD_KEYS.map(k => {
      const base = LARGE_PER_STAR[k.slice(-1)];
      return [k, Math.round(base * (1 + (rng() * 2 - 1) * jitter))];
    })),
    prices: {},
    extractMode,
    intermediateInventory: {},
    alchemyBonus: 0,
  };
}

// 중간재 일부 종류를 0~6개씩 보유
export function makeIntermediateInventory(rng: Rng): Record<string, number> {
  return Object.fromEntries(
    INTERMEDIATE_ITEMS.filter(() => rng() < 0.4).map(item => [item.name, Math.floor(rng() * 7)])
  );
}

export function makeRandomInput(rng: Rng, maxTotal: number, withIntermediates = false): CalcInput {
  const modes: CalcInput["extractMode"][] = ["all", "all", "exclude", "only"];
  return {
    inventory: makeInventory(50 + Math.floor(rng() * (maxTotal - 50)), rng),
    prices: makePrices(rng() * 0.3, rng),
    extractMode: modes[Math.floor(rng() * modes.length)],
    intermediateInventory: withIntermediates ? makeIntermediateInventory(rng) : {},
    alchemyBonus: randomAlchemyBonus(rng),
  };
}
