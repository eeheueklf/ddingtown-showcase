# ILP 모델 설명

제작 계산기(게임 안에서는 "연금")의 수학적 엔진. 100줄 남짓의 선언형 모델로 15가지 어패류, 2단계 중간재, 짝수 배치 규칙을 단일 선형 모델로 풀어낸다.

구현: [`src/solve-ilp.ts`](../src/solve-ilp.ts)

## 1. 개념 한 줄

> **"어떻게 풀지"를 안 가르치고 "뭘 만족해야 하는지"만 선언하면, 솔버가 수익 최대인 꼭짓점을 찾아주는 선언형 최적화.**

- 변수: 각 아이템을 몇 개 생산할지 (정수)
- 목적: `max Σ(판매가 - 비용) × 생산량`
- 제약: 재고 상한 + 중간재 흐름 균형

## 2. 왜 필요했나 — 휴리스틱의 한계

### 측정된 문제 (1,000케이스, `--free-subs --mode=all`: 부재료 비용 0, 희석액 모드 all)

| 지표 | 휴리스틱 | ILP |
|---|---|---|
| 최적해 일치율 | **11.2%** | 100% |
| 평균 수익 gap | 0.24% | 0% |
| 최악 수익 gap | 8.49% | 0% |
| 실행 불가능한 계획 | **89건 (8.9%)** | 0건 |

### 구체적 결함

1. **정수 조건 미반영** — Cramer's Rule 기반 연속 LP 꼭짓점을 정수로 반올림 → 대부분 비최적
2. **재고 double-count** — T2를 어패류로 환산해 재고에 합산 → 다른 레시피가 같은 어패류를 두 번 쓰는 상황 발생
3. **배치 올림 사후 보정** — 1·2성 짝수 묶음 규칙을 사후에 반올림 → 재고 부족 플랜 생성
4. **잉여 재료 역환산 버그** — T1 잉여가 "그 T1을 만들 때 썼던 어패류"로 역환산돼 어패류 잉여로 표시됨

## 3. 모델 — 수식 한 장

```
변수:  x_name ≥ 0, 정수  (각 아이템)

목적:  max  Σ (판매가 × (1+전문가보너스) - 부재료비) × x_완성품
            - Σ 부재료비 × x_중간재

제약:
  (어패류)  Σ(각 레시피 사용량) × x_name ≤ floor(재고/amount) × amount
  (중간재)  Σ(생산량) × x_name - Σ(소비량) × x_name ≥ -보유량
  (정수)    x_name ∈ ℤ⁺
```

### 핵심 트릭 1: `-보유량`을 제약식 하한에

```
bal_수호핵:  생산 - 소비 ≥ -1   (1개 보유)
         ↔  소비 ≤ 생산 + 1
```

보유분이 **"공짜 생산"**처럼 모델에 들어간다. "보유분을 먼저 쓸지 새로 만들지" 분기가 **코드에 존재하지 않음** — 둘 다 "소비 가능한 공급원"으로 합쳐짐.

### 핵심 트릭 2: 배치 올림 사전 반영

```
sea_굴1:  Σ(사용량) ≤ floor(재고 / amount) × amount
```

재고 상한을 batch 크기로 미리 floor해서 **1·2성 짝수 묶음 규칙**을 솔버가 자동 지키게 함. 사후 반올림 없음.

### 핵심 트릭 3: 제약식 분리

- `bal_T1` 제약식에는 T1 소비·생산만 등장
- `sea_굴1` 제약식에는 **어패류를 직접 쓰는 레시피만** 등장
- **두 제약식 간 통로가 없다** → T2를 어패류로 "환산"하지 않음 → double-count 불가능

## 4. 왜 빠른가

### 벤치 결과 (`bench/scale.ts`, 결과는 [`results/scale.csv`](../results/scale.csv))

| 재고 | ILP p50 | 휴리스틱 p50 (all mode) |
|---|---|---|
| 100개 | 0.78ms | 0.13ms |
| 1,000개 | 0.46ms | 1.19ms |
| 10,000개 | 0.60ms | 10.3ms |
| 50,000개 | 0.43ms | 50.8ms |
| **293,760개** | **0.29ms** | **592ms** |

(Node v22, Windows x64, 2026-12-06 측정)

재고 2,900배 증가해도 **ILP 시간은 그대로**. 반면 휴리스틱은 **재고에 비례해 선형 증가**.

### 세 가지 이유

**① 재고 크기와 "거의" 무관**
- 재고는 부등식의 상한값 숫자일 뿐 (`≤ 100` vs `≤ 293,760` → 비교 1번)
- 솔버 작업량 = 변수 수(~50) × 제약식 수(~35), 재고 숫자와 분리

**② Simplex의 꼭짓점 성질**
- 연속 LP의 최적해는 **반드시 feasible region의 꼭짓점**에 존재
- Simplex는 꼭짓점에서 꼭짓점으로 "오르는 방향으로만" 이동
- `O(변수 × 제약)` 수준에 수렴

**③ Branch-and-Bound 가지치기**
- 연속 LP 해가 소수면 분할 (`x ≤ k`, `x ≥ k+1`)
- 각 가지에서 **연속 LP가 주는 상한값**이 "현재 최선"보다 작으면 **그 가지 통째로 버림**
- 수백만 조합이 실제로는 수십 개만 평가

## 5. 구현 상세

`solveSeafoodIlp(input, timeBudgetMs): IlpResult`

### 입력
```ts
interface IlpInput {
  inventory: Record<string, number>;             // 어패류 재고
  prices: Record<string, number>;                // 부재료 시세
  extractMode: "all" | "exclude" | "only";       // 희석액 모드
  intermediateInventory: Record<string, number>; // T1/T2 보유
  alchemyBonus: number;                          // 전문가 가격 보너스
}
```

### 변수 생성 (`solve-ilp.ts:43-70`)

모든 아이템을 순회하며 각 아이템의 LP 변수를 만든다:
- 완성품(`baseValue` 있음): `profit`에 `+(판매가×(1+보너스))` 기여, 정수 조건 추가
- 중간재: `bal_${name}` 제약식에 `+produces` 생산 기여, 보유분을 하한으로
- 재료 연결: 다른 변수의 `bal_${ingredient}` 계수에 `-amount` 소비

### 솔버 호출 (`solve-ilp.ts:74-82`)

```ts
solver.Solve({
  optimize: "profit",
  opType: "max",
  constraints, variables, ints,
  options: { timeout: timeBudgetMs, tolerance: 0 },
})
```

`javascript-lp-solver`의 **branch-and-bound** 구현 사용.

### 주의사항 (`solve-ilp.ts:33-34`)

> `javascript-lp-solver`는 `Solve()` 호출 시 `constraints`/`variables` 객체를 직접 변이(mutate)한다. 따라서 동일 객체로 두 번 solve를 호출하면 두 번째 결과가 오염된다 → 단일 solve만 사용.

## 6. 검증

### 교차검증 (`bench/`)

| 스크립트 | 역할 |
|---|---|
| `brute-force.ts` | 완전탐색 — ILP 최적해의 ground truth |
| `ilp-vs-bf.ts` | ILP가 완전탐색과 동일한지 500건 확인 |
| `accuracy.ts` | 휴리스틱 vs ILP 1,000케이스 정확도 비교 |
| `scale.ts` | 크기별 성능 벤치 (tinybench) |

### 결과 저장

`results/`
- `accuracy_{조건}.json` — 정확도 요약 지표
- `scale.csv` — 크기별 지연시간
- `accuracy-worst-heuristic_{조건}.json` — 최악 gap 상위 5건
- `ilp-slowest_{조건}.json` — ILP 느린 상위 5건

## 7. 참고

- 솔버 라이브러리: [javascript-lp-solver](https://www.npmjs.com/package/javascript-lp-solver) v1.x
- LP 이론: Simplex method (Dantzig, 1947) + Branch-and-Bound (Land & Doig, 1960)
- 선언형 최적화: Constraint Programming과 혼동 주의 — ILP는 선형 부등식만 다룸
