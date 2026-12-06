import { mkdirSync, writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import type { CalcInput } from "../src/heuristic";
import { makeRandomInput, mulberry32 } from "./inputs";
import { evaluatePlan, solveIlp } from "./ilp";
import { IMPLS } from "./impls";

const CASES = Number(process.argv[2] ?? 1_000);
const MAX_TOTAL = 5_000;
const SEED = 7;
const FREE_SUBS = process.argv.includes("--free-subs");
const MODE_ARG = process.argv.find(a => a.startsWith("--mode="))?.split("=")[1] as CalcInput["extractMode"] | undefined;

const TAG = [FREE_SUBS ? "free-subs" : "", MODE_ARG ? `mode-${MODE_ARG}` : ""].filter(Boolean).join("_") || "default";

type ImplName = keyof typeof IMPLS;
type Stats = {
  matches: number; ms: number; times: number[]; gapSum: number; maxGap: number; profitSum: number;
  negative: number; aboveIlp: number; reportedMismatch: number; reportedDiffSum: number; infeasible: number;
  worst: { gap: number; heuristic: number; optimal: number; input: CalcInput }[];
};

function sanityCheck() {
  // 아쿠아 펄스 파편(굴3×2, 미역3×1, 소라3×2, 성게3×1) 정확히 10개분 → 10 × 21833
  const input: CalcInput = {
    inventory: { 굴3: 20, 미역3: 10, 소라3: 20, 성게3: 10 },
    prices: {},
    extractMode: "exclude",
    intermediateInventory: {},
    alchemyBonus: 0,
  };
  const expected = 10 * 21833;
  const ilp = solveIlp(input).netProfit;
  for (const [name, calculate] of Object.entries(IMPLS)) {
    const heuristic = calculate(input).netProfit;
    if (heuristic !== expected || ilp !== expected) {
      throw new Error(`sanity check failed (${name}): expected ${expected}, heuristic ${heuristic}, ilp ${ilp}`);
    }
  }
}

function main() {
  sanityCheck();
  const warmupRng = mulberry32(SEED + 1);
  for (let i = 0; i < 50; i++) {
    const input = makeRandomInput(warmupRng, MAX_TOTAL);
    solveIlp(input);
    Object.values(IMPLS).forEach(calculate => calculate(input));
  }
  const rng = mulberry32(SEED);
  const stats = Object.fromEntries(Object.keys(IMPLS).map(name => [name, {
    matches: 0, ms: 0, times: [], gapSum: 0, maxGap: 0, profitSum: 0,
    negative: 0, aboveIlp: 0, reportedMismatch: 0, reportedDiffSum: 0, infeasible: 0, worst: [],
  }])) as unknown as Record<ImplName, Stats>;
  let ilpMs = 0, optimalSum = 0;
  const ilpTimes: { ms: number; input: CalcInput }[] = [];

  for (let i = 0; i < CASES; i++) {
    const input = makeRandomInput(rng, MAX_TOTAL, i % 2 === 1);
    if (FREE_SUBS) input.prices = {};
    if (MODE_ARG) input.extractMode = MODE_ARG;

    let t = performance.now();
    const ilp = solveIlp(input);
    const ilpElapsed = performance.now() - t;
    ilpMs += ilpElapsed;
    ilpTimes.push({ ms: ilpElapsed, input });
    const optimal = ilp.netProfit;
    optimalSum += optimal;

    const check = evaluatePlan(input, ilp.craftResults);
    if (!check.feasible || check.netProfit !== optimal) {
      throw new Error(`case ${i}: ILP 해 검증 실패 (feasible=${check.feasible}, ${check.netProfit} ≠ ${optimal})`);
    }

    for (const [name, calculate] of Object.entries(IMPLS) as [ImplName, (typeof IMPLS)[ImplName]][]) {
      const s = stats[name];
      t = performance.now();
      const result = calculate(input);
      const elapsed = performance.now() - t;
      s.ms += elapsed;
      s.times.push(elapsed);

      const evaluated = evaluatePlan(input, result.craftResults);
      if (!evaluated.feasible) {
        s.infeasible++;
        continue;
      }
      const heuristic = evaluated.netProfit;
      if (heuristic !== result.netProfit) {
        s.reportedMismatch++;
        s.reportedDiffSum += heuristic - result.netProfit;
      }

      if (heuristic > optimal) s.aboveIlp++;
      if (heuristic < 0) s.negative++;
      const gap = optimal > 0 ? (optimal - heuristic) / optimal : 0;
      if (gap <= 1e-9) s.matches++;
      s.gapSum += gap;
      s.maxGap = Math.max(s.maxGap, gap);
      s.profitSum += heuristic;
      s.worst.push({ gap, heuristic, optimal, input });
    }
    if ((i + 1) % 100 === 0) console.log(`${i + 1}/${CASES}`);
  }

  const summary = Object.fromEntries(Object.entries(stats).map(([name, s]) => [name, {
    optimalMatchRate: +((s.matches / CASES) * 100).toFixed(2),
    meanGapPct: +((s.gapSum / CASES) * 100).toFixed(4),
    maxGapPct: +(s.maxGap * 100).toFixed(4),
    totalProfitRatioPct: +((s.profitSum / optimalSum) * 100).toFixed(2),
    negativeProfit: s.negative,
    meanMs: +(s.ms / CASES).toFixed(4),
    aboveIlp: s.aboveIlp,
    reportedNetProfitMismatch: s.reportedMismatch,
    reportedUnderstatementMean: s.reportedMismatch ? Math.round(s.reportedDiffSum / s.reportedMismatch) : 0,
    infeasiblePlans: s.infeasible,
  }]));
  console.table(summary);
  console.log(`cases ${CASES} | maxTotal ${MAX_TOTAL} | seed ${SEED} | freeSubs ${FREE_SUBS} | mode ${MODE_ARG ?? "random"} | ILP mean ${(ilpMs / CASES).toFixed(4)}ms | node ${process.version}`);
  const latency = (times: number[]) => {
    const sorted = [...times].sort((a, b) => a - b);
    const q = (p: number) => +sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))].toFixed(3);
    return { mean: +(times.reduce((a, b) => a + b, 0) / times.length).toFixed(3), p50: q(0.5), p95: q(0.95), p99: q(0.99), max: q(1) };
  };
  const latencies = {
    ...Object.fromEntries(Object.entries(stats).map(([name, s]) => [name, latency(s.times)])),
    ilp: latency(ilpTimes.map(x => x.ms)),
  };
  console.table(latencies);
  for (const [name, s] of Object.entries(stats)) {
    if (s.aboveIlp > 0) console.warn(`⚠ ${name}: ILP보다 높은 케이스 ${s.aboveIlp}건 — ILP 모델 점검 필요`);
  }

  mkdirSync("results", { recursive: true });
  writeFileSync(`results/accuracy_${TAG}.json`, JSON.stringify({
    cases: CASES, maxTotal: MAX_TOTAL, seed: SEED, ilpMeanMs: +(ilpMs / CASES).toFixed(4), node: process.version, ...summary, latencies,
  }, null, 2));
  const slowestIlp = [...ilpTimes].sort((a, b) => b.ms - a.ms).slice(0, 5);
  writeFileSync(`results/ilp-slowest_${TAG}.json`, JSON.stringify(slowestIlp, null, 2));
  for (const [name, s] of Object.entries(stats)) {
    const worst = s.worst.sort((a, b) => b.gap - a.gap).slice(0, 5);
    writeFileSync(`results/accuracy-worst-${name}_${TAG}.json`, JSON.stringify(worst, null, 2));
  }
  console.log(`→ results/accuracy_${TAG}.json, accuracy-worst-heuristic_${TAG}.json, ilp-slowest_${TAG}.json`);
}

main();
