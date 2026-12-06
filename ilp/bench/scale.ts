import { mkdirSync, writeFileSync } from "node:fs";
import { Bench } from "tinybench";
import type { CalcInput } from "../src/heuristic";
import { makeLargeInput, makeScaleInput } from "./inputs";
import { IMPLS } from "./impls";
import { solveIlp } from "./ilp";

const MODES = ["all", "exclude"] as const;
const CASES: { label: string; make: (mode: CalcInput["extractMode"]) => CalcInput }[] = [
  ...[100, 1_000, 5_000, 10_000, 50_000].map(size => ({ label: String(size), make: (mode: CalcInput["extractMode"]) => makeScaleInput(size, mode) })),
  { label: "large", make: mode => makeLargeInput(mode) },
  ...[1, 2, 3].map(seed => ({ label: `large±10%#${seed}`, make: (mode: CalcInput["extractMode"]) => makeLargeInput(mode, 0.1, seed) })),
];
const RUNNERS: Record<string, (input: CalcInput) => { netProfit: number }> = {
  ...IMPLS,
  ilp: input => solveIlp(input, 60_000),
};

const percentile = (sorted: ArrayLike<number>, p: number) =>
  sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];

async function main() {
  const rows: Record<string, string | number>[] = [];

  for (const [impl, calculate] of Object.entries(RUNNERS)) {
    for (const mode of MODES) {
      for (const { label, make } of CASES) {
        const input = make(mode);
        const { netProfit } = calculate(input);
        const total = Object.values(input.inventory).reduce((s, v) => s + v, 0);

        const bench = new Bench({ time: 1_000, iterations: 10, warmupTime: 200, retainSamples: true });
        bench.add(`${impl}/${mode}/${label}`, () => { calculate(input); });
        await bench.run();

        const result = bench.tasks[0].result;
        if (!result || !("latency" in result)) throw new Error(`${impl}/${mode}/${label}: benchmark failed`);
        const { latency } = result;
        rows.push({
          impl,
          mode,
          case: label,
          total,
          mean_ms: +latency.mean.toFixed(4),
          p50_ms: +latency.p50.toFixed(4),
          p95_ms: latency.samples ? +percentile(latency.samples, 0.95).toFixed(4) : NaN,
          max_ms: +latency.max.toFixed(4),
          samples: latency.samplesCount,
          netProfit,
        });
        console.log(`done ${impl}/${mode}/${label}`);
      }
    }
  }

  console.table(rows);
  console.log(`node ${process.version} | ${process.platform} ${process.arch}`);

  mkdirSync("results", { recursive: true });
  const header = Object.keys(rows[0]);
  const csv = [header.join(","), ...rows.map(r => header.map(h => r[h]).join(","))].join("\n");
  writeFileSync("results/scale.csv", csv);
  console.log("→ results/scale.csv");
}

main();
