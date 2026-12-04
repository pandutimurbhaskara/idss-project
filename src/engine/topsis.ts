import type { KosAlternative, LeafCriterion, ScoredAlternative, TopsisResult } from '../types/dss';

function rankDescending(items: { alternativeId: string; score: number }[]): ScoredAlternative[] {
  const sorted = [...items].sort((a, b) => b.score - a.score);
  return sorted.map((item, idx) => {
    let k = idx;
    while (k > 0 && Math.abs(sorted[k - 1].score - item.score) < 1e-12) {
      k--;
    }
    return { ...item, rank: k + 1 };
  });
}

export function computeTopsis(
  alternatives: KosAlternative[],
  leafCriteria: LeafCriterion[],
  weights: Record<string, number>
): TopsisResult {
  const m = alternatives.length;
  const L = leafCriteria.length;
  const alternativeIds = alternatives.map((a) => a.id);
  const leafIds = leafCriteria.map((c) => c.id);

  const decisionMatrix = alternatives.map((alt) =>
    leafCriteria.map((c) => alt.values[c.id] ?? 0)
  );

  // Step 1: Column Euclidean norms & normalized matrix R
  const columnNorms = leafCriteria.map((_, j) => {
    let sumSq = 0;
    for (let i = 0; i < m; i++) {
      sumSq += decisionMatrix[i][j] * decisionMatrix[i][j];
    }
    return Math.sqrt(sumSq);
  });

  const normalizedMatrix = decisionMatrix.map((row) =>
    row.map((val, j) => (columnNorms[j] > 0 ? val / columnNorms[j] : 0))
  );

  // Step 2: Weighted normalized matrix Y
  const weightedMatrix = normalizedMatrix.map((row) =>
    row.map((r, j) => (weights[leafIds[j]] ?? 0) * r)
  );

  // Step 3: Positive (A+) and Negative (A-) ideal solutions
  const idealPositive = Array<number>(L).fill(0);
  const idealNegative = Array<number>(L).fill(0);
  for (let j = 0; j < L; j++) {
    const col = weightedMatrix.map((row) => row[j]);
    const colMax = col.length > 0 ? Math.max(...col) : 0;
    const colMin = col.length > 0 ? Math.min(...col) : 0;
    if (leafCriteria[j].type === 'benefit') {
      idealPositive[j] = colMax;
      idealNegative[j] = colMin;
    } else {
      idealPositive[j] = colMin;
      idealNegative[j] = colMax;
    }
  }

  // Step 4: Euclidean distances D+ and D-
  const distancePositive = weightedMatrix.map((row) => {
    let sumSq = 0;
    for (let j = 0; j < L; j++) {
      const diff = idealPositive[j] - row[j];
      sumSq += diff * diff;
    }
    return Math.sqrt(sumSq);
  });

  const distanceNegative = weightedMatrix.map((row) => {
    let sumSq = 0;
    for (let j = 0; j < L; j++) {
      const diff = row[j] - idealNegative[j];
      sumSq += diff * diff;
    }
    return Math.sqrt(sumSq);
  });

  // Step 5: Preference score Vi = D- / (D- + D+)
  const rawScores = alternativeIds.map((alternativeId, i) => {
    const denom = distanceNegative[i] + distancePositive[i];
    const score = denom > 0 ? distanceNegative[i] / denom : 0.5;
    return { alternativeId, score };
  });

  return {
    alternativeIds,
    leafIds,
    decisionMatrix,
    columnNorms,
    normalizedMatrix,
    weightedMatrix,
    idealPositive,
    idealNegative,
    distancePositive,
    distanceNegative,
    scores: rankDescending(rawScores),
  };
}
