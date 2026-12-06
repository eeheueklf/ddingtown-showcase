import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { bruteForce } from "../bench/brute-force";
import { makeInventory, makePrices, mulberry32, randomAlchemyBonus } from "../bench/inputs";
import { simulatePlan, type CalcInput } from "../src/heuristic";
import { solveSeafoodIlp } from "../src/solve-ilp";

const base = { inventory: {}, prices: {}, extractMode: "all" as const, alchemyBonus: 0 };

describe("solveSeafoodIlp", () => {
  const cases: [string, CalcInput, number][] = [
    ["핵 3종", { ...base, intermediateInventory: { "물결 수호의 핵": 1, "질서 파괴의 핵": 1, "활력 붕괴의 핵": 1 } }, 5159],
    ["결정 3종", { ...base, intermediateInventory: { "활기 보존의 결정": 1, "파도 침식의 결정": 1, "격류 재생의 결정": 1 } }, 11131],
    ["정수 세트", { ...base, intermediateInventory: { "수호의 정수": 1, "파동의 정수": 1, "혼란의 정수": 1, "생명의 정수": 2, "부식의 정수": 1 } }, 5159],
    ["아쿠아 10개", { ...base, extractMode: "exclude", inventory: { 굴3: 20, 미역3: 10, 소라3: 20, 성게3: 10 }, intermediateInventory: {} }, 218330],
  ];
  for (const [label, input, expected] of cases) {
    it(label, () => {
      const ilp = solveSeafoodIlp(input, 5_000);
      assert.equal(ilp.timedOut, false);
      assert.equal(ilp.objective, expected);
    });
  }

  it("무작위 500건에서 완전탐색과 같은 최적값을 내고, 해가 게임 규칙상 실행 가능하다", () => {
    const modes: CalcInput["extractMode"][] = ["all", "all", "exclude", "only"];
    const rng = mulberry32(777);
    for (let i = 0; i < 500; i++) {
      const input: CalcInput = {
        inventory: makeInventory(30 + Math.floor(rng() * 300), rng),
        prices: rng() < 0.7 ? makePrices(rng(), rng) : {},
        extractMode: modes[Math.floor(rng() * 4)],
        intermediateInventory: {},
        alchemyBonus: randomAlchemyBonus(rng),
      };
      const ilp = solveSeafoodIlp(input, 10_000);
      const plan = simulatePlan(input, ilp.craftResults);
      assert.deepEqual(
        { i, timedOut: ilp.timedOut, objective: ilp.objective, feasible: plan.feasible, simulated: plan.result.netProfit },
        { i, timedOut: false, objective: bruteForce(input), feasible: true, simulated: ilp.objective },
      );
    }
  });
});
