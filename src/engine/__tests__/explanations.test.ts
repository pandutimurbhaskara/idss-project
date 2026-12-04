import { describe, it, expect } from 'vitest';
import katex from 'katex';
import {
  explainAhpNormCell,
  explainAhpPriorityCell,
  explainAhpWeightedSumCell,
  explainAhpConsistencyRatioCell,
  explainAhpGlobalSubWeight,
  explainAhpAltPriorityCell,
  explainAhpFinalScoreCell,
  explainTopsisColumnNorm,
  explainTopsisNormalizedCell,
  explainTopsisWeightedCell,
  explainTopsisIdealCell,
  explainTopsisDistanceCell,
  explainTopsisPreferenceCell,
  explainSawExtremeCell,
  explainSawNormalizedCell,
  explainSawWeightedCell,
  explainSawFinalScoreCell,
} from '../explanations';
import { DEFAULT_ALTERNATIVES, DEFAULT_CRITERIA, getLeafCriteria } from '../../data/ugmKosDataset';
import { AHP_PRESETS } from '../../data/ahpPresets';
import { computeFullAhp } from '../ahp';
import { computeTopsis } from '../topsis';
import { computeSaw } from '../saw';

describe('Calculation cell explanations (AHP, TOPSIS, SAW)', () => {
  const preset = AHP_PRESETS[0];
  const leaves = getLeafCriteria(DEFAULT_CRITERIA);
  const { hierarchy, ranking } = computeFullAhp(
    DEFAULT_ALTERNATIVES,
    DEFAULT_CRITERIA,
    preset.level1Pairs,
    preset.subPairs
  );
  const topsis = computeTopsis(DEFAULT_ALTERNATIVES, leaves, hierarchy.globalLeafWeights);
  const saw = computeSaw(DEFAULT_ALTERNATIVES, leaves, hierarchy.globalLeafWeights);

  it('builds exact AHP Level-1 matrix, sub-weight, and alternative priority explanations', () => {
    const l1Labels = DEFAULT_CRITERIA.map((c) => `${c.code} ${c.name}`);

    const normExp = explainAhpNormCell(hierarchy.level1, 0, 1, l1Labels);
    expect(normExp.formula).toContain('A(i,j)');
    expect(normExp.substitution).toContain('/');
    expect(normExp.result).toBe(hierarchy.level1.normalizedMatrix[0][1].toFixed(4));

    const prioExp = explainAhpPriorityCell(hierarchy.level1, 0, l1Labels);
    expect(prioExp.substitution).toContain(`/ ${DEFAULT_CRITERIA.length}`);
    expect(prioExp.result).toBe(hierarchy.level1.priorityVector[0].toFixed(4));

    const axExp = explainAhpWeightedSumCell(hierarchy.level1, 0, l1Labels);
    expect(axExp.formula).toContain('(Ax)');
    expect(axExp.result).toBe(hierarchy.level1.weightedSumVector[0].toFixed(4));

    const ratioExp = explainAhpConsistencyRatioCell(hierarchy.level1, 0, l1Labels);
    expect(ratioExp.result).toBe(hierarchy.level1.consistencyVector[0].toFixed(4));

    const subExp = explainAhpGlobalSubWeight('C6 Public Facilities', 'C6.1 Bus Stops', 0.12, 0.2, 0.024);
    expect(subExp.substitution).toContain('0.1200');
    expect(subExp.substitution).toContain('0.2000');
    expect(subExp.result).toBe('0.0240');

    // Cost leaf (C1 Monthly Rent) uses inverse formula; Benefit leaf (C3 Room Size) uses direct sum
    const costAltExp = explainAhpAltPriorityCell(DEFAULT_ALTERNATIVES, leaves, ranking.priorityMatrix, 0, 0);
    expect(costAltExp.formula).toContain('1 / x');
    expect(costAltExp.result).toBe(ranking.priorityMatrix[0][0].toFixed(4));

    const benefitAltExp = explainAhpAltPriorityCell(DEFAULT_ALTERNATIVES, leaves, ranking.priorityMatrix, 0, 2);
    expect(benefitAltExp.formula).toContain('x_ij / Σ');
    expect(benefitAltExp.result).toBe(ranking.priorityMatrix[0][2].toFixed(4));

    const a1Score = ranking.scores.find((s) => s.alternativeId === 'A1')!.score;
    const finalExp = explainAhpFinalScoreCell(
      DEFAULT_ALTERNATIVES[0],
      leaves,
      ranking.priorityMatrix[0],
      hierarchy.globalLeafWeights,
      a1Score
    );
    expect(finalExp.result).toBe(a1Score.toFixed(4));
  });

  it('builds exact TOPSIS step 1–5 cell explanations (Norm, R, Y, A+/A-, D+/D-, Vi)', () => {
    const normExp = explainTopsisColumnNorm(DEFAULT_ALTERNATIVES, leaves, topsis, 1);
    expect(normExp.formula).toContain('√');
    expect(normExp.result).toBe(topsis.columnNorms[1].toFixed(4));

    const rExp = explainTopsisNormalizedCell(DEFAULT_ALTERNATIVES, leaves, topsis, 0, 1);
    expect(rExp.substitution).toContain('0.35');
    expect(rExp.result).toBe(topsis.normalizedMatrix[0][1].toFixed(4));

    const yExp = explainTopsisWeightedCell(
      DEFAULT_ALTERNATIVES,
      leaves,
      topsis,
      hierarchy.globalLeafWeights,
      0,
      1
    );
    expect(yExp.result).toBe(topsis.weightedMatrix[0][1].toFixed(4));

    // C1 Monthly Rent is Cost -> A+ uses min, A- uses max
    const posCost = explainTopsisIdealCell(leaves, topsis, 'positive', 0);
    expect(posCost.formula.toLowerCase()).toContain('min');
    expect(posCost.result).toBe(topsis.idealPositive[0].toFixed(4));

    const negCost = explainTopsisIdealCell(leaves, topsis, 'negative', 0);
    expect(negCost.formula.toLowerCase()).toContain('max');
    expect(negCost.result).toBe(topsis.idealNegative[0].toFixed(4));

    const dPosExp = explainTopsisDistanceCell(DEFAULT_ALTERNATIVES[0], leaves, topsis, 0, 'positive');
    expect(dPosExp.result).toBe(topsis.distancePositive[0].toFixed(4));

    const dNegExp = explainTopsisDistanceCell(DEFAULT_ALTERNATIVES[0], leaves, topsis, 0, 'negative');
    expect(dNegExp.result).toBe(topsis.distanceNegative[0].toFixed(4));

    const v1 = topsis.scores.find((s) => s.alternativeId === 'A1')!.score;
    const vExp = explainTopsisPreferenceCell(
      DEFAULT_ALTERNATIVES[0],
      topsis.distancePositive[0],
      topsis.distanceNegative[0],
      v1
    );
    expect(vExp.formula).toContain('D_i⁻ / (D_i⁻ + D_i⁺)');
    expect(vExp.result).toBe(v1.toFixed(4));
  });

  it('builds exact SAW Benefit/Cost normalization, weighted contribution, and Si explanations', () => {
    const extCost = explainSawExtremeCell(leaves, saw, 0);
    expect(extCost.formula.toLowerCase()).toContain('min');

    const rCost = explainSawNormalizedCell(DEFAULT_ALTERNATIVES, leaves, saw, 0, 0);
    expect(rCost.formula).toContain('min');
    expect(rCost.result).toBe(saw.normalizedMatrix[0][0].toFixed(4));

    const rBen = explainSawNormalizedCell(DEFAULT_ALTERNATIVES, leaves, saw, 0, 2);
    expect(rBen.formula).toContain('max');
    expect(rBen.result).toBe(saw.normalizedMatrix[0][2].toFixed(4));

    const wExp = explainSawWeightedCell(
      DEFAULT_ALTERNATIVES,
      leaves,
      saw,
      hierarchy.globalLeafWeights,
      0,
      2
    );
    expect(wExp.result).toBe(saw.weightedMatrix[0][2].toFixed(4));

    const s1 = saw.scores.find((s) => s.alternativeId === 'A1')!.score;
    const finalExp = explainSawFinalScoreCell(DEFAULT_ALTERNATIVES[0], leaves, saw, 0, s1);
    expect(finalExp.result).toBe(s1.toFixed(4));
  });

  it('produces valid KaTeX-parseable LaTeX for every AHP, TOPSIS, and SAW explanation', () => {
    const l1Labels = DEFAULT_CRITERIA.map((c) => `${c.code} ${c.name}`);
    const allExplanations = [
      explainAhpNormCell(hierarchy.level1, 0, 1, l1Labels),
      explainAhpPriorityCell(hierarchy.level1, 0, l1Labels),
      explainAhpWeightedSumCell(hierarchy.level1, 0, l1Labels),
      explainAhpConsistencyRatioCell(hierarchy.level1, 0, l1Labels),
      explainAhpGlobalSubWeight('C6 Public Facilities', 'C6.1 Bus Stops', 0.12, 0.2, 0.024),
      explainAhpAltPriorityCell(DEFAULT_ALTERNATIVES, leaves, ranking.priorityMatrix, 0, 0),
      explainAhpAltPriorityCell(DEFAULT_ALTERNATIVES, leaves, ranking.priorityMatrix, 0, 2),
      explainAhpFinalScoreCell(
        DEFAULT_ALTERNATIVES[0],
        leaves,
        ranking.priorityMatrix[0],
        hierarchy.globalLeafWeights,
        ranking.scores.find((s) => s.alternativeId === 'A1')!.score
      ),
      explainTopsisColumnNorm(DEFAULT_ALTERNATIVES, leaves, topsis, 0),
      explainTopsisNormalizedCell(DEFAULT_ALTERNATIVES, leaves, topsis, 0, 1),
      explainTopsisWeightedCell(DEFAULT_ALTERNATIVES, leaves, topsis, hierarchy.globalLeafWeights, 0, 1),
      explainTopsisIdealCell(leaves, topsis, 'positive', 0),
      explainTopsisIdealCell(leaves, topsis, 'negative', 2),
      explainTopsisDistanceCell(DEFAULT_ALTERNATIVES[0], leaves, topsis, 0, 'positive'),
      explainTopsisDistanceCell(DEFAULT_ALTERNATIVES[0], leaves, topsis, 0, 'negative'),
      explainTopsisPreferenceCell(
        DEFAULT_ALTERNATIVES[0],
        topsis.distancePositive[0],
        topsis.distanceNegative[0],
        topsis.scores.find((s) => s.alternativeId === 'A1')!.score
      ),
      explainSawExtremeCell(leaves, saw, 0),
      explainSawNormalizedCell(DEFAULT_ALTERNATIVES, leaves, saw, 0, 0),
      explainSawNormalizedCell(DEFAULT_ALTERNATIVES, leaves, saw, 0, 2),
      explainSawWeightedCell(DEFAULT_ALTERNATIVES, leaves, saw, hierarchy.globalLeafWeights, 0, 2),
      explainSawFinalScoreCell(
        DEFAULT_ALTERNATIVES[0],
        leaves,
        saw,
        0,
        saw.scores.find((s) => s.alternativeId === 'A1')!.score
      ),
    ];

    for (const exp of allExplanations) {
      expect(exp.formulaLatex.length).toBeGreaterThan(2);
      expect(exp.substitutionLatex.length).toBeGreaterThan(2);
      expect(() => katex.renderToString(exp.formulaLatex, { throwOnError: true })).not.toThrow();
      expect(() => katex.renderToString(exp.substitutionLatex, { throwOnError: true })).not.toThrow();
    }
  });
});
