
import { RECIPES } from "../src/data/fisher";
import type { CalcInput } from "../src/heuristic";
import { SEAFOOD_KEYS } from "./inputs";


const SUB_MAP: Record<string, { name: string; ratio: number }[]> = {
  "굴1": [{ name: "점토", ratio: 1 }], "소라1": [{ name: "모래", ratio: 2 }], "문어1": [{ name: "흙", ratio: 4 }],
  "미역1": [{ name: "자갈", ratio: 2 }], "성게1": [{ name: "화강암", ratio: 1 }],
  "굴2": [{ name: "해초", ratio: 3 }, { name: "참나무잎", ratio: 3 }], "소라2": [{ name: "해초", ratio: 3 }, { name: "가문비나무잎", ratio: 3 }],
  "문어2": [{ name: "해초", ratio: 3 }, { name: "자작나무잎", ratio: 3 }], "미역2": [{ name: "해초", ratio: 3 }, { name: "벚나무잎", ratio: 3 }],
  "성게2": [{ name: "해초", ratio: 3 }, { name: "짙은참나무잎", ratio: 3 }],
};

// 독립 완전탐색: 희석액 수량 t를 고정하면 성급별 3변수 문제로 분리됨
export function bruteForce(input: CalcInput, seafoodWeight = 0): number {
  const { prices, alchemyBonus, extractMode } = input;
  const pool = SEAFOOD_KEYS.map((k, i) => i >= 10 ? input.inventory[k] || 0 : Math.floor((input.inventory[k] || 0) / 2) * 2);
  const parityCost = SEAFOOD_KEYS.map(k => (SUB_MAP[k] ?? []).reduce((s, sub) => s + (prices[sub.name] || 0) * sub.ratio, 0));
  const recipes = RECIPES.filter(r => extractMode === "exclude" ? r.tier !== 0 : extractMode === "only" ? r.tier === 0 : true)
    .map(r => {
      const margin = Math.floor(r.baseValue * (1 + alchemyBonus)) - Object.entries(r.subs).reduce((s, [n, q]) => s + (prices[n] || 0) * q, 0);
      const req = new Array(15).fill(0);
      r.req.forEach(({ seafood, star, amount }) => { req[SEAFOOD_KEYS.indexOf(`${seafood}${star}`)] = amount; });
      return { tier: r.tier, margin: margin + seafoodWeight * req.reduce((s, q) => s + q, 0), req };
    })
    ;
  const tonic = recipes.find(r => r.tier === 0);
  const maxT = tonic ? Math.min(...tonic.req.map((q, k) => q > 0 ? Math.floor(pool[k] / q) : Infinity)) : 0;

  let best = 0;
  for (let t = 0; t <= maxT; t++) {
    let total = tonic ? t * tonic.margin : 0;
    let ok = true;
    for (const star of [1, 2, 3]) {
      const slots = [0, 1, 2, 3, 4].map(i => (star - 1) * 5 + i);
      const base = slots.map(k => (tonic ? tonic.req[k] * t : 0));
      if (slots.some((k, j) => (k >= 10 ? base[j] : Math.ceil(base[j] / 2) * 2) > pool[k])) { ok = false; break; }
      const rs = recipes.filter(r => r.tier === star);
      const bound = (r: typeof rs[number]) => Math.min(...slots.map(k => r.req[k] > 0 ? Math.floor(pool[k] / r.req[k]) : Infinity));
      const ub = [0, 1, 2].map(i => rs[i] ? bound(rs[i]) : 0);
      let starBest = -Infinity;
      for (let a = 0; a <= ub[0]; a++) for (let b = 0; b <= ub[1]; b++) for (let c = 0; c <= ub[2]; c++) {
        const x = [a, b, c];
        let v = 0, feas = true;
        for (let j = 0; j < 5 && feas; j++) {
          const k = slots[j];
          let u = base[j];
          rs.forEach((r, i) => { u += r.req[k] * x[i]; });
          const actual = k >= 10 ? u : Math.ceil(u / 2) * 2;
          if (actual > pool[k]) feas = false;
          v -= (actual - u) * parityCost[k];
        }
        if (!feas) { if (rs[2]) break; else continue; }
        rs.forEach((r, i) => { v += r.margin * x[i]; });
        if (v > starBest) starBest = v;
      }
      // 희석액 몫의 쌍 올림 비용은 x=0일 때도 반영되어 있음
      total += starBest;
    }
    if (ok && total > best) best = total;
  }
  return best;
}

