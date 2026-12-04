import { describe, it, expect } from 'vitest';
import { computeSaw } from '../saw';
import type { KosAlternative, LeafCriterion } from '../../types/dss';

describe('SAW engine — Benefit/Cost normalization & edge cases', () => {
  it('computes exact Benefit (x/max) and Cost (min/x) linear normalization and weighted sum', () => {
    const criteria: LeafCriterion[] = [
      { id: 'C1', code: 'C1', name: 'Rent', type: 'cost', unit: 'IDR' },
      { id: 'C2', code: 'C2', name: 'Facilities', type: 'benefit', unit: '1-10' },
      { id: 'C3', code: 'C3', name: 'Bus', type: 'benefit', unit: 'count' },
    ];
    const alts: KosAlternative[] = [
      { id: 'A1', code: 'A1', name: 'Cheap', area: 'Sekip', genderType: 'Campur', notes: '', enabled: true, values: { C1: 1000, C2: 5, C3: 0 } },
      { id: 'A2', code: 'A2', name: 'Comfy', area: 'Jakal', genderType: 'Campur', notes: '', enabled: true, values: { C1: 2000, C2: 10, C3: 0 } },
    ];
    const res = computeSaw(alts, criteria, { C1: 0.4, C2: 0.4, C3: 0.2 });
    expect(res.normalizedMatrix[0]).toEqual([1, 0.5, 0]);
    expect(res.normalizedMatrix[1]).toEqual([0.5, 1, 0]);
    expect(res.scores[0].score).toBeCloseTo(0.6, 6);
    expect(res.scores[1].score).toBeCloseTo(0.6, 6);
  });
});
