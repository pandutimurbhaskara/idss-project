import type {
  AhpMatrixResult,
  AhpRankingResult,
  Criterion,
  InconsistencyHint,
  KosAlternative,
  LeafCriterion,
  MultiLevelAhpResult,
  PairwiseMap,
  ScoredAlternative,
} from '../types/dss';
import { getLeafCriteria, pairKey } from '../data/ugmKosDataset';

export const SAATY_RI: Record<number, number> = {
  1: 0,
  2: 0,
  3: 0.58,
  4: 0.9,
  5: 1.12,
  6: 1.24,
  7: 1.32,
  8: 1.41,
  9: 1.45,
  10: 1.49,
  11: 1.51,
  12: 1.48,
  13: 1.56,
  14: 1.57,
  15: 1.59,
};

export const SAATY_SCALE: number[] = [
  1 / 9,
  1 / 8,
  1 / 7,
  1 / 6,
  1 / 5,
  1 / 4,
  1 / 3,
  1 / 2,
  1,
  2,
  3,
  4,
  5,
  6,
  7,
  8,
  9,
];

function nearestSaatyValue(ratio: number): number {
  let best = 1;
  let bestDist = Infinity;
  for (const s of SAATY_SCALE) {
    const dist = Math.abs(Math.log(ratio) - Math.log(s));
    if (dist < bestDist) {
      bestDist = dist;
      best = s;
    }
  }
  return best;
}

export function buildPairwiseMatrix(ids: string[], pairs: PairwiseMap): number[][] {
  const n = ids.length;
  const matrix: number[][] = Array.from({ length: n }, () => Array<number>(n).fill(1));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const fwd = pairs[pairKey(ids[i], ids[j])];
      const rev = pairs[pairKey(ids[j], ids[i])];
      let val = 1;
      if (typeof fwd === 'number' && Number.isFinite(fwd) && fwd > 0) {
        val = fwd;
      } else if (typeof rev === 'number' && Number.isFinite(rev) && rev > 0) {
        val = 1 / rev;
      }
      matrix[i][j] = val;
      matrix[j][i] = 1 / val;
    }
  }
  return matrix;
}

export function computeAhpMatrix(ids: string[], pairs: PairwiseMap): AhpMatrixResult {
  const n = ids.length;
  const pairwiseMatrix = buildPairwiseMatrix(ids, pairs);

  const columnSums = Array<number>(n).fill(0);
  for (let j = 0; j < n; j++) {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      sum += pairwiseMatrix[i][j];
    }
    columnSums[j] = sum;
  }

  const normalizedMatrix = pairwiseMatrix.map((row) =>
    row.map((val, j) => (columnSums[j] > 0 ? val / columnSums[j] : 1 / n))
  );

  const priorityVector = normalizedMatrix.map(
    (row) => row.reduce((acc, v) => acc + v, 0) / n
  );

  const weightedSumVector = pairwiseMatrix.map((row) =>
    row.reduce((acc, val, j) => acc + val * priorityVector[j], 0)
  );

  const consistencyVector = weightedSumVector.map((ax, i) =>
    priorityVector[i] > 0 ? ax / priorityVector[i] : n
  );

  const lambdaMax =
    n > 0 ? consistencyVector.reduce((acc, v) => acc + v, 0) / n : 0;

  const ci = n <= 2 ? 0 : Math.max(0, (lambdaMax - n) / (n - 1));
  const ri = SAATY_RI[n] ?? SAATY_RI[15];
  const cr = ri === 0 ? 0 : ci / ri;
  const isConsistent = cr <= 0.1;

  let topInconsistentPair: InconsistencyHint | null = null;
  if (n >= 3) {
    let maxDev = 1;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const implied = priorityVector[j] > 0 ? priorityVector[i] / priorityVector[j] : 1;
        const actual = pairwiseMatrix[i][j];
        const dev = Math.max(actual / implied, implied / actual);
        if (dev > maxDev) {
          maxDev = dev;
          topInconsistentPair = {
            idA: ids[i],
            idB: ids[j],
            currentValue: actual,
            suggestedValue: nearestSaatyValue(implied),
            deviationRatio: dev,
          };
        }
      }
    }
  }

  return {
    ids,
    pairwiseMatrix,
    columnSums,
    normalizedMatrix,
    priorityVector,
    weightedSumVector,
    consistencyVector,
    lambdaMax,
    ci,
    ri,
    cr,
    isConsistent,
    topInconsistentPair,
  };
}

export function computeMultiLevelAhp(
  criteria: Criterion[],
  level1Pairs: PairwiseMap,
  subPairs: Record<string, PairwiseMap>
): MultiLevelAhpResult {
  const level1Ids = criteria.map((c) => c.id);
  const level1 = computeAhpMatrix(level1Ids, level1Pairs);

  const subResults: Record<string, AhpMatrixResult> = {};
  const globalLeafWeights: Record<string, number> = {};

  let cih2 = level1.cr;
  let rih2 = level1.ri;
  let allSubConsistent = true;

  criteria.forEach((criterion, idx) => {
    const parentWeight = level1.priorityVector[idx];
    if (criterion.subCriteria && criterion.subCriteria.length > 0) {
      const subIds = criterion.subCriteria.map((s) => s.id);
      const subRes = computeAhpMatrix(subIds, subPairs[criterion.id] ?? {});
      subResults[criterion.id] = subRes;
      if (!subRes.isConsistent) {
        allSubConsistent = false;
      }
      cih2 += parentWeight * subRes.cr;
      rih2 += parentWeight * subRes.ri;
      criterion.subCriteria.forEach((sub, sIdx) => {
        globalLeafWeights[sub.id] = parentWeight * subRes.priorityVector[sIdx];
      });
    } else {
      globalLeafWeights[criterion.id] = parentWeight;
    }
  });

  const crh2 = rih2 > 0 ? cih2 / rih2 : 0;
  const isHierarchyConsistent = level1.isConsistent && allSubConsistent && crh2 <= 0.1;

  return {
    level1,
    subResults,
    globalLeafWeights,
    cih2,
    rih2,
    crh2,
    isHierarchyConsistent,
  };
}

export function computeQuantitativeAlternativePriorities(
  alternatives: KosAlternative[],
  leafCriteria: LeafCriterion[]
): number[][] {
  const m = alternatives.length;
  const L = leafCriteria.length;
  const matrix: number[][] = Array.from({ length: m }, () => Array<number>(L).fill(0));
  if (m === 0 || L === 0) return matrix;

  for (let j = 0; j < L; j++) {
    const leaf = leafCriteria[j];
    if (leaf.type === 'benefit') {
      const vals = alternatives.map((a) => Math.max(0, a.values[leaf.id] ?? 0));
      const sum = vals.reduce((acc, v) => acc + v, 0);
      for (let i = 0; i < m; i++) {
        matrix[i][j] = sum > 0 ? vals[i] / sum : 1 / m;
      }
    } else {
      const invs = alternatives.map((a) => {
        const v = a.values[leaf.id] ?? 0;
        return v > 0 ? 1 / v : 0;
      });
      const sum = invs.reduce((acc, v) => acc + v, 0);
      for (let i = 0; i < m; i++) {
        matrix[i][j] = sum > 0 ? invs[i] / sum : 1 / m;
      }
    }
  }

  return matrix;
}

export function synthesizeAhpRanking(
  alternativeIds: string[],
  priorityMatrix: number[][],
  globalWeights: number[]
): AhpRankingResult {
  const raw = alternativeIds.map((alternativeId, i) => {
    const row = priorityMatrix[i] ?? [];
    const score = globalWeights.reduce((acc, w, j) => acc + (row[j] ?? 0) * w, 0);
    return { alternativeId, score };
  });

  const sorted = [...raw].sort((a, b) => b.score - a.score);
  const scores: ScoredAlternative[] = sorted.map((item, idx) => {
    let rank = idx + 1;
    if (idx > 0 && Math.abs(sorted[idx - 1].score - item.score) < 1e-12) {
      rank = idx;
      let k = idx - 1;
      while (k > 0 && Math.abs(sorted[k - 1].score - item.score) < 1e-12) {
        k--;
      }
      rank = k + 1;
    }
    return { ...item, rank };
  });

  return {
    alternativeIds,
    priorityMatrix,
    scores,
  };
}

export function computeFullAhp(
  alternatives: KosAlternative[],
  criteria: Criterion[],
  level1Pairs: PairwiseMap,
  subPairs: Record<string, PairwiseMap>
): { hierarchy: MultiLevelAhpResult; ranking: AhpRankingResult } {
  const hierarchy = computeMultiLevelAhp(criteria, level1Pairs, subPairs);
  const leaves = getLeafCriteria(criteria);
  const priorityMatrix = computeQuantitativeAlternativePriorities(alternatives, leaves);
  const globalWeightVec = leaves.map((l) => hierarchy.globalLeafWeights[l.id] ?? 0);
  const ranking = synthesizeAhpRanking(
    alternatives.map((a) => a.id),
    priorityMatrix,
    globalWeightVec
  );
  return { hierarchy, ranking };
}
