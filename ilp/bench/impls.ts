import { calculateSeafoodProfit as heuristic } from "../src/heuristic";

// 비교 대상: ILP 이전에 쓰던 반올림 기반 계산 방식
export const IMPLS = { heuristic } as const;
