import type { KosAlternative, LeafCriterion, SawResult, ScoredAlternative } from '../types/dss';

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

export function computeSaw(
  alternatives: KosAlternative[],
  leafCriteria: LeafCriterion[],
  weights: Record<string, number>
): SawResult {
  const m = alternatives.length;
  const L = leafCriteria.length;
  const alternativeIds = alternatives.map((a) => a.id);
  const leafIds = leafCriteria.map((c) => c.id);

  const decisionMatrix = alternatives.map((alt) =>
    leafCriteria.map((c) => alt.values[c.id] ?? 0)
  );

  // Column extremes: max for Benefit, min for Cost
  const columnExtremes = Array<number>(L).fill(0);
  for (let j = 0; j < L; j++) {
    const col = decisionMatrix.map((row) => row[j]);
    if (col.length === 0) {
      columnExtremes[j] = 0;
    } else if (leafCriteria[j].type === 'benefit') {
      columnExtremes[j] = Math.max(...col);
    } else {
      columnExtremes[j] = Math.min(...col);
    }
  }

  // Step 1: Linear normalization (Benefit: x / max, Cost: min / x)
  const normalizedMatrix: number[][] = Array.from({ length: m }, (_, i) =>
    leafCriteria.map((c, j) => {
      const val = decisionMatrix[i][j];
      const ext = columnExtremes[j];
      if (c.type === 'benefit') {
        return ext > 0 ? val / ext : 0;
      }
      return val > 0 ? ext / val : 0;
    })
  );

  // Step 2: Weighted contributions & final weighted sum Si
  const weightedMatrix = normalizedMatrix.map((row) =>
    row.map((r, j) => (weights[leafIds[j]] ?? 0) * r)
  );

  const rawScores = alternativeIds.map((alternativeId, i) => ({
    alternativeId,
    score: weightedMatrix[i].reduce((acc, v) => acc + v, 0),
  }));

  return {
    alternativeIds,
    leafIds,
    decisionMatrix,
    columnExtremes,
    normalizedMatrix,
    weightedMatrix,
    scores: rankDescending(rawScores),
  };
}
