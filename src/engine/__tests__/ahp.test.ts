import { describe, it, expect } from 'vitest';
import {
  computeAhpMatrix,
  computeMultiLevelAhp,
  computeQuantitativeAlternativePriorities,
  synthesizeAhpRanking,
} from '../ahp';
import { DEFAULT_CRITERIA, DEFAULT_ALTERNATIVES, getLeafCriteria, pairKey } from '../../data/ugmKosDataset';
import { AHP_PRESETS } from '../../data/ahpPresets';
import type { Criterion } from '../../types/dss';

describe('AHP engine — IDSS 09 golden tests & edge cases', () => {
  it('reproduces IDSS 09 Study Case 1 (Motor Matic 1-Level, Slides 14–21)', () => {
    const ids = ['Model', 'Kehandalan', 'KBB'];
    const pairs = {
      [pairKey('Model', 'Kehandalan')]: 0.5,
      [pairKey('Model', 'KBB')]: 3,
      [pairKey('Kehandalan', 'KBB')]: 4,
    };
    const l1 = computeAhpMatrix(ids, pairs);
    expect(l1.priorityVector[0]).toBeCloseTo(0.32, 2);
    expect(l1.priorityVector[1]).toBeCloseTo(0.56, 2);
    expect(l1.priorityVector[2]).toBeCloseTo(0.12, 2);
    expect(l1.lambdaMax).toBeCloseTo(3.02, 2);
    expect(l1.ci).toBeCloseTo(0.01, 2);
    expect(l1.cr).toBeCloseTo(0.016, 2);
    expect(l1.isConsistent).toBe(true);

    // Slide 18-21 alternative priority synthesis
    const altIds = ['Beat', 'Mio', 'Spin', 'Vario'];
    const mRes = computeAhpMatrix(altIds, {
      [pairKey('Beat', 'Mio')]: 1 / 4,
      [pairKey('Beat', 'Spin')]: 4,
      [pairKey('Beat', 'Vario')]: 1 / 6,
      [pairKey('Mio', 'Spin')]: 4,
      [pairKey('Mio', 'Vario')]: 1 / 4,
      [pairKey('Spin', 'Vario')]: 1 / 5,
    });
    const kRes = computeAhpMatrix(altIds, {
      [pairKey('Beat', 'Mio')]: 2,
      [pairKey('Beat', 'Spin')]: 5,
      [pairKey('Beat', 'Vario')]: 1,
      [pairKey('Mio', 'Spin')]: 3,
      [pairKey('Mio', 'Vario')]: 2,
      [pairKey('Spin', 'Vario')]: 1 / 4,
    });
    const kbbRaw = [4.4, 4.7, 5.5, 5.8];
    const kbbSum = kbbRaw.reduce((a, b) => a + b, 0);
    const kbbPriorities = kbbRaw.map((v) => v / kbbSum);
    const pMatrix = altIds.map((_, i) => [mRes.priorityVector[i], kRes.priorityVector[i], kbbPriorities[i]]);
    const ranked = synthesizeAhpRanking(altIds, pMatrix, l1.priorityVector);
    expect(ranked.scores.map((s) => s.alternativeId)).toEqual(['Vario', 'Beat', 'Mio', 'Spin']);
    expect(ranked.scores[0].score).toBeCloseTo(0.36, 2);
  });

  it('reproduces IDSS 09 Study Case 2 (Multi-Level Model Sub-Criteria & CRH2, Slides 24–29)', () => {
    const motorCriteria: Criterion[] = [
      {
        id: 'Model',
        code: 'C1',
        name: 'Model',
        type: 'benefit',
        unit: 'score',
        subCriteria: [
          { id: 'Konv', code: 'C1.1', name: 'Konvensional', type: 'benefit', unit: 'score' },
          { id: 'Mill', code: 'C1.2', name: 'Millenium', type: 'benefit', unit: 'score' },
          { id: 'Std', code: 'C1.3', name: 'Standard', type: 'benefit', unit: 'score' },
        ],
      },
      { id: 'Kehandalan', code: 'C2', name: 'Kehandalan', type: 'benefit', unit: 'score' },
      { id: 'KBB', code: 'C3', name: 'KBB', type: 'benefit', unit: 'L' },
    ];
    const res = computeMultiLevelAhp(
      motorCriteria,
      {
        [pairKey('Model', 'Kehandalan')]: 0.5,
        [pairKey('Model', 'KBB')]: 3,
        [pairKey('Kehandalan', 'KBB')]: 4,
      },
      {
        Model: {
          [pairKey('Konv', 'Mill')]: 1 / 4,
          [pairKey('Konv', 'Std')]: 1 / 3,
          [pairKey('Mill', 'Std')]: 2,
        },
      }
    );
    // Exact IEEE-754 precision (Slide 27 rounded intermediate CI=0.015 to 0.02 giving 0.034; exact CR2 is 0.0158)
    expect(res.subResults.Model.priorityVector[0]).toBeCloseTo(0.12, 2);
    expect(res.subResults.Model.priorityVector[1]).toBeCloseTo(0.56, 2);
    expect(res.subResults.Model.priorityVector[2]).toBeCloseTo(0.32, 2);
    expect(res.subResults.Model.cr).toBeCloseTo(0.0158, 3);
    expect(res.cih2).toBeCloseTo(0.0208, 3);
    expect(res.rih2).toBeCloseTo(0.7654, 3);
    expect(res.crh2).toBeCloseTo(0.0272, 3);
    expect(res.isHierarchyConsistent).toBe(true);
    const weightSum = Object.values(res.globalLeafWeights).reduce((a, b) => a + b, 0);
    expect(weightSum).toBeCloseTo(1, 6);
  });

  it('handles n=2 criteria without NaN, inverse Cost scoring, all-zero Benefit column, and flags inconsistent pair', () => {
    const n2 = computeAhpMatrix(['A', 'B'], { [pairKey('A', 'B')]: 3 });
    expect(n2.cr).toBe(0);
    expect(n2.isConsistent).toBe(true);

    const inconsistent = computeAhpMatrix(['A', 'B', 'C'], {
      [pairKey('A', 'B')]: 9,
      [pairKey('B', 'C')]: 9,
      [pairKey('A', 'C')]: 1 / 9,
    });
    expect(inconsistent.cr).toBeGreaterThan(0.1);
    expect(inconsistent.isConsistent).toBe(false);
    expect(inconsistent.topInconsistentPair).not.toBeNull();

    const twoAlts = [
      { ...DEFAULT_ALTERNATIVES[0], values: { ...DEFAULT_ALTERNATIVES[0].values, monthlyRent: 1_000_000, busStops: 0 } },
      { ...DEFAULT_ALTERNATIVES[1], values: { ...DEFAULT_ALTERNATIVES[1].values, monthlyRent: 2_000_000, busStops: 0 } },
    ];
    const leaves = getLeafCriteria(DEFAULT_CRITERIA);
    const pMat = computeQuantitativeAlternativePriorities(twoAlts, leaves);
    const rentIdx = leaves.findIndex((l) => l.id === 'monthlyRent');
    const busIdx = leaves.findIndex((l) => l.id === 'busStops');
    expect(pMat[0][rentIdx]).toBeCloseTo(2 / 3, 4);
    expect(pMat[1][rentIdx]).toBeCloseTo(1 / 3, 4);
    expect(pMat[0][busIdx]).toBeCloseTo(0.5, 4);
    expect(pMat[1][busIdx]).toBeCloseTo(0.5, 4);
  });

  it('verifies all 3 pre-seeded UGM AHP presets have CR1, CR2, CRH2 < 0.10', () => {
    for (const preset of AHP_PRESETS) {
      const res = computeMultiLevelAhp(DEFAULT_CRITERIA, preset.level1Pairs, preset.subPairs);
      expect(res.level1.cr, `${preset.id} CR1`).toBeLessThan(0.1);
      expect(res.subResults.publicFacilities.cr, `${preset.id} CR2`).toBeLessThan(0.1);
      expect(res.crh2, `${preset.id} CRH2`).toBeLessThan(0.1);
      const total = Object.values(res.globalLeafWeights).reduce((a, b) => a + b, 0);
      expect(total).toBeCloseTo(1, 6);
    }
  });
});
