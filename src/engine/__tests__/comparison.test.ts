import { describe, it, expect } from 'vitest';
import {
  computeSpearmanRho,
  redistributeLevel1Weights,
  compareMethods,
  runSensitivityScenario,
} from '../comparison';
import { DEFAULT_CRITERIA, DEFAULT_ALTERNATIVES, getLeafCriteria } from '../../data/ugmKosDataset';
import { AHP_PRESETS } from '../../data/ahpPresets';
import { computeFullAhp } from '../ahp';
import { computeTopsis } from '../topsis';
import { computeSaw } from '../saw';

describe('Comparison & What-If sensitivity engine', () => {
  it('computes Spearman rho accurately for identical (+1), reversed (-1), and constant (0) rank vectors', () => {
    const ids = ['A1', 'A2', 'A3', 'A4'];
    expect(computeSpearmanRho({ A1: 1, A2: 2, A3: 3, A4: 4 }, { A1: 1, A2: 2, A3: 3, A4: 4 }, ids)).toBeCloseTo(1, 6);
    expect(computeSpearmanRho({ A1: 1, A2: 2, A3: 3, A4: 4 }, { A1: 4, A2: 3, A3: 2, A4: 1 }, ids)).toBeCloseTo(-1, 6);
    expect(computeSpearmanRho({ A1: 2.5, A2: 2.5, A3: 2.5, A4: 2.5 }, { A1: 1, A2: 2, A3: 3, A4: 4 }, ids)).toBe(0);
  });

  it('redistributes Level-1 weights to sum=1 including dragging to 100% and back down without NaN', () => {
    const w0 = { C1: 0.5, C2: 0.3, C3: 0.2 };
    const pinned = redistributeLevel1Weights(w0, 'C1', 1);
    expect(pinned).toEqual({ C1: 1, C2: 0, C3: 0 });

    const unpinned = redistributeLevel1Weights(pinned, 'C1', 0.4);
    expect(unpinned.C1).toBeCloseTo(0.4, 6);
    expect(unpinned.C2).toBeCloseTo(0.3, 6);
    expect(unpinned.C3).toBeCloseTo(0.3, 6);
    expect(Object.values(unpinned).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
  });

  it('compares AHP/TOPSIS/SAW on UGM dataset and detects rank shift when Rent weight rises to 85%', () => {
    const preset = AHP_PRESETS[0];
    const leaves = getLeafCriteria(DEFAULT_CRITERIA);
    const { hierarchy, ranking: ahp } = computeFullAhp(
      DEFAULT_ALTERNATIVES,
      DEFAULT_CRITERIA,
      preset.level1Pairs,
      preset.subPairs
    );
    const topsis = computeTopsis(DEFAULT_ALTERNATIVES, leaves, hierarchy.globalLeafWeights);
    const saw = computeSaw(DEFAULT_ALTERNATIVES, leaves, hierarchy.globalLeafWeights);
    const cmp = compareMethods(DEFAULT_ALTERNATIVES, ahp, topsis, saw);

    expect(cmp.rows).toHaveLength(8);
    expect(['full', 'majority', 'divergent']).toContain(cmp.consensusLevel);

    const baselineL1 = Object.fromEntries(
      DEFAULT_CRITERIA.map((c, idx) => [c.id, hierarchy.level1.priorityVector[idx]])
    );
    const rentHeavy = redistributeLevel1Weights(baselineL1, 'monthlyRent', 0.85);
    const sens = runSensitivityScenario(DEFAULT_ALTERNATIVES, DEFAULT_CRITERIA, hierarchy, rentHeavy, cmp);
    expect(sens.comparison.topPicks.saw).toBe('A7');
    expect(sens.anyTopPickChanged).toBe(
      sens.comparison.topPicks.ahp !== cmp.topPicks.ahp ||
        sens.comparison.topPicks.topsis !== cmp.topPicks.topsis ||
        sens.comparison.topPicks.saw !== cmp.topPicks.saw
    );
  });
});
