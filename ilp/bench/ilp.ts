import {
  simulatePlan,
  type CalcInput,
} from "../src/heuristic";
import { solveSeafoodIlp } from "../src/solve-ilp";

export type IlpResult = { netProfit: number; craftResults: Record<string, number> };

// 기준해: 계산기와 같은 다단계 ILP를 넉넉한 시간 예산으로 풀고, 예산 초과(최적 미보장)는 실패로 처리
export function solveIlp(input: CalcInput, timeoutMs = 30_000): IlpResult {
  const ilp = solveSeafoodIlp(input, timeoutMs);
  if (ilp.timedOut) throw new Error(`ILP가 ${timeoutMs}ms 안에 최적성을 증명하지 못함`);
  return { netProfit: ilp.objective, craftResults: ilp.craftResults };
}

// 제작 계획을 게임 규칙 기준(보유 중간재 차감, 배치 단위 제작)으로 재평가
export function evaluatePlan(input: CalcInput, craftResults: Record<string, number>) {
  const { result, feasible } = simulatePlan(input, craftResults);
  return { netProfit: result.netProfit, feasible };
}
