import { solveSeafoodIlp } from "../src/solve-ilp";
import { bruteForce } from "./brute-force";
import { makeInventory, makePrices, makeIntermediateInventory, mulberry32, randomAlchemyBonus } from "./inputs";
import type { CalcInput } from "../src/heuristic";

const modes: CalcInput["extractMode"][] = ["all", "all", "exclude", "only"];
const rng = mulberry32(777);
const N = 500;
let mismatch = 0, ilpTimeout = 0;
const examples: { bf: number; ilp: number; input: CalcInput }[] = [];

for (let i = 0; i < N; i++) {
  const input: CalcInput = {
    inventory: makeInventory(30 + Math.floor(rng() * 300), rng),
    prices: rng() < 0.7 ? makePrices(rng(), rng) : {},
    extractMode: modes[Math.floor(rng() * 4)],
    intermediateInventory: {},
    alchemyBonus: randomAlchemyBonus(rng),
  };
  const bf = bruteForce(input);
  const ilp = solveSeafoodIlp(input, 10_000);
  if (ilp.timedOut) { ilpTimeout++; continue; }
  if (ilp.objective !== bf) {
    mismatch++;
    if (examples.length < 3) examples.push({ bf, ilp: ilp.objective, input });
  }
}

console.log(`[ILP vs brute force] ${N} 케이스, mismatch ${mismatch}, ILP timeout ${ilpTimeout}`);
if (examples.length) {
  console.log("예시 mismatch:");
  for (const ex of examples) console.log(`  bf=${ex.bf} ilp=${ex.ilp} diff=${ex.ilp - ex.bf}`);
}
