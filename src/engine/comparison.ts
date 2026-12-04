import type {
  AhpRankingResult,
  ComparisonResult,
  ComparisonRow,
  ConsensusLevel,
  Criterion,
  KosAlternative,
  MultiLevelAhpResult,
  SawResult,
  SensitivityResult,
  TopsisResult,
} from '../types/dss';
import { getLeafCriteria } from '../data/ugmKosDataset';
import { computeQuantitativeAlternativePriorities, synthesizeAhpRanking } from './ahp';
import { computeTopsis } from './topsis';
import { computeSaw } from './saw';

const EPS = 1e-12;

export function assignCompetitionRanks(
  scores: { alternativeId: string; score: number }[]
): Record<string, number> {
  const sorted = [...scores].sort((a, b) => b.score - a.score);
  const ranks: Record<string, number> = {};
  for (let i = 0; i < sorted.length; i++) {
    let k = i;
    while (k > 0 && Math.abs(sorted[k - 1].score - sorted[i].score) < EPS) {
      k--;
    }
    ranks[sorted[i].alternativeId] = k + 1;
  }
  return ranks;
}

export function assignAverageRanks(
  scores: { alternativeId: string; score: number }[]
): Record<string, number> {
  const sorted = [...scores].sort((a, b) => b.score - a.score);
  const ranks: Record<string, number> = {};
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j + 1 < sorted.length && Math.abs(sorted[j + 1].score - sorted[i].score) < EPS) {
      j++;
    }
    const avgRank = (i + 1 + (j + 1)) / 2;
    for (let k = i; k <= j; k++) {
      ranks[sorted[k].alternativeId] = avgRank;
    }
    i = j + 1;
  }
  return ranks;
}

export function computeSpearmanRho(
  ranksA: Record<string, number>,
  ranksB: Record<string, number>,
  ids: string[]
): number {
  const n = ids.length;
  if (n < 2) return 0;

  const a = ids.map((id) => ranksA[id] ?? 0);
  const b = ids.map((id) => ranksB[id] ?? 0);
  const meanA = a.reduce((s, v) => s + v, 0) / n;
  const meanB = b.reduce((s, v) => s + v, 0) / n;

  let cov = 0;
  let varA = 0;
  let varB = 0;
  for (let i = 0; i < n; i++) {
    const da = a[i] - meanA;
    const db = b[i] - meanB;
    cov += da * db;
    varA += da * da;
    varB += db * db;
  }

  const denom = Math.sqrt(varA * varB);
  if (denom < EPS) return 0;
  return Math.max(-1, Math.min(1, cov / denom));
}

export function compareMethods(
  alternatives: KosAlternative[],
  ahp: AhpRankingResult,
  topsis: TopsisResult,
  saw: SawResult
): ComparisonResult {
  const ids = alternatives.map((a) => a.id);

  const ahpScoreMap = Object.fromEntries(ahp.scores.map((s) => [s.alternativeId, s.score]));
  const topsisScoreMap = Object.fromEntries(topsis.scores.map((s) => [s.alternativeId, s.score]));
  const sawScoreMap = Object.fromEntries(saw.scores.map((s) => [s.alternativeId, s.score]));

  const ahpComp = assignCompetitionRanks(ahp.scores);
  const topsisComp = assignCompetitionRanks(topsis.scores);
  const sawComp = assignCompetitionRanks(saw.scores);

  const ahpAvg = assignAverageRanks(ahp.scores);
  const topsisAvg = assignAverageRanks(topsis.scores);
  const sawAvg = assignAverageRanks(saw.scores);

  const rows: ComparisonRow[] = alternatives
    .map((alt) => {
      const rA = ahpComp[alt.id] ?? alternatives.length;
      const rT = topsisComp[alt.id] ?? alternatives.length;
      const rS = sawComp[alt.id] ?? alternatives.length;
      const maxR = Math.max(rA, rT, rS);
      const minR = Math.min(rA, rT, rS);
      return {
        alternativeId: alt.id,
        code: alt.code,
        name: alt.name,
        area: alt.area,
        ahpScore: ahpScoreMap[alt.id] ?? 0,
        ahpRank: rA,
        topsisScore: topsisScoreMap[alt.id] ?? 0,
        topsisRank: rT,
        sawScore: sawScoreMap[alt.id] ?? 0,
        sawRank: rS,
        averageRank: (rA + rT + rS) / 3,
        rankSpread: maxR - minR,
      };
    })
    .sort((a, b) => a.averageRank - b.averageRank || b.topsisScore - a.topsisScore);

  const topAhp = ahp.scores[0]?.alternativeId ?? '';
  const topTopsis = topsis.scores[0]?.alternativeId ?? '';
  const topSaw = saw.scores[0]?.alternativeId ?? '';

  let consensusLevel: ConsensusLevel = 'divergent';
  let consensusWinnerId: string | null = null;
  if (topAhp && topAhp === topTopsis && topTopsis === topSaw) {
    consensusLevel = 'full';
    consensusWinnerId = topAhp;
  } else if (topAhp && (topAhp === topTopsis || topAhp === topSaw)) {
    consensusLevel = 'majority';
    consensusWinnerId = topAhp;
  } else if (topTopsis && topTopsis === topSaw) {
    consensusLevel = 'majority';
    consensusWinnerId = topTopsis;
  }

  return {
    rows,
    topPicks: { ahp: topAhp, topsis: topTopsis, saw: topSaw },
    consensusLevel,
    consensusWinnerId,
    spearman: {
      ahpTopsis: computeSpearmanRho(ahpAvg, topsisAvg, ids),
      ahpSaw: computeSpearmanRho(ahpAvg, sawAvg, ids),
      topsisSaw: computeSpearmanRho(topsisAvg, sawAvg, ids),
    },
  };
}

export function redistributeLevel1Weights(
  current: Record<string, number>,
  changedId: string,
  newWeight: number
): Record<string, number> {
  const keys = Object.keys(current);
  if (keys.length === 0) return {};
  if (keys.length === 1) return { [keys[0]]: 1 };

  const clamped = Math.max(0, Math.min(1, Number.isFinite(newWeight) ? newWeight : 0));
  const otherKeys = keys.filter((k) => k !== changedId);
  const remaining = Math.max(0, 1 - clamped);
  const otherSum = otherKeys.reduce((acc, k) => acc + Math.max(0, current[k] ?? 0), 0);

  const next: Record<string, number> = { [changedId]: clamped };
  if (otherSum > EPS) {
    for (const k of otherKeys) {
      next[k] = (Math.max(0, current[k] ?? 0) / otherSum) * remaining;
    }
  } else {
    const share = remaining / otherKeys.length;
    for (const k of otherKeys) {
      next[k] = share;
    }
  }
  return next;
}

export function runSensitivityScenario(
  alternatives: KosAlternative[],
  criteria: Criterion[],
  baselineHierarchy: MultiLevelAhpResult,
  level1Weights: Record<string, number>,
  baselineComparison: ComparisonResult
): SensitivityResult {
  const globalLeafWeights: Record<string, number> = {};
  for (const c of criteria) {
    const parentW = Math.max(0, level1Weights[c.id] ?? 0);
    if (c.subCriteria && c.subCriteria.length > 0) {
      const subRes = baselineHierarchy.subResults[c.id];
      c.subCriteria.forEach((s, idx) => {
        const localW = subRes?.priorityVector[idx] ?? 1 / c.subCriteria!.length;
        globalLeafWeights[s.id] = parentW * localW;
      });
    } else {
      globalLeafWeights[c.id] = parentW;
    }
  }

  const leaves = getLeafCriteria(criteria);
  const pMat = computeQuantitativeAlternativePriorities(alternatives, leaves);
  const globalWeightVec = leaves.map((l) => globalLeafWeights[l.id] ?? 0);
  const ahp = synthesizeAhpRanking(
    alternatives.map((a) => a.id),
    pMat,
    globalWeightVec
  );
  const topsis = computeTopsis(alternatives, leaves, globalLeafWeights);
  const saw = computeSaw(alternatives, leaves, globalLeafWeights);
  const comparison = compareMethods(alternatives, ahp, topsis, saw);

  const changedMethods = {
    ahp: comparison.topPicks.ahp !== baselineComparison.topPicks.ahp,
    topsis: comparison.topPicks.topsis !== baselineComparison.topPicks.topsis,
    saw: comparison.topPicks.saw !== baselineComparison.topPicks.saw,
  };

  return {
    level1Weights,
    globalLeafWeights,
    ahp,
    topsis,
    saw,
    comparison,
    anyTopPickChanged: changedMethods.ahp || changedMethods.topsis || changedMethods.saw,
    changedMethods,
  };
}
