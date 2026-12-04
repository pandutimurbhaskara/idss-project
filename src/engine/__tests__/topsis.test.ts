import { describe, it, expect } from 'vitest';
import { computeTopsis } from '../topsis';
import type { KosAlternative, LeafCriterion } from '../../types/dss';

describe('TOPSIS engine — IDSS 08 DIY Warehouse golden test & edge cases', () => {
  it('reproduces IDSS 08 Slides 21–30 exact values (Ngemplak, Kalasan, Kota Gedhe)', () => {
    const criteria: LeafCriterion[] = [
      { id: 'C1', code: 'C1', name: 'Jarak Pasar', type: 'cost', unit: 'km' },
      { id: 'C2', code: 'C2', name: 'Kepadatan', type: 'benefit', unit: 'org/km2' },
      { id: 'C3', code: 'C3', name: 'Jarak Pabrik', type: 'cost', unit: 'km' },
      { id: 'C4', code: 'C4', name: 'Jarak Gudang', type: 'benefit', unit: 'km' },
      { id: 'C5', code: 'C5', name: 'Harga Tanah', type: 'cost', unit: 'rb/m2' },
    ];
    const alts: KosAlternative[] = [
      {
        id: 'A1',
        code: 'A1',
        name: 'Ngemplak',
        area: 'DIY',
        genderType: 'Campur',
        notes: '',
        enabled: true,
        values: { C1: 0.75, C2: 2000, C3: 18, C4: 50, C5: 500 },
      },
      {
        id: 'A2',
        code: 'A2',
        name: 'Kalasan',
        area: 'DIY',
        genderType: 'Campur',
        notes: '',
        enabled: true,
        values: { C1: 0.5, C2: 1500, C3: 20, C4: 40, C5: 450 },
      },
      {
        id: 'A3',
        code: 'A3',
        name: 'Kota Gedhe',
        area: 'DIY',
        genderType: 'Campur',
        notes: '',
        enabled: true,
        values: { C1: 0.9, C2: 2050, C3: 35, C4: 35, C5: 800 },
      },
    ];
    const weights = { C1: 5, C2: 3, C3: 4, C4: 4, C5: 2 };
    const res = computeTopsis(alts, criteria, weights);

    expect(res.idealPositive[0]).toBeCloseTo(1.9627, 4);
    expect(res.idealNegative[0]).toBeCloseTo(3.5328, 4);
    expect(res.distancePositive).toEqual([
      expect.closeTo(0.9871, 3),
      expect.closeTo(0.7706, 3),
      expect.closeTo(2.4418, 3),
    ]);
    expect(res.distanceNegative).toEqual([
      expect.closeTo(1.9849, 3),
      expect.closeTo(2.1991, 3),
      expect.closeTo(0.5104, 3),
    ]);
    expect(res.scores[0].alternativeId).toBe('A2');
    expect(res.scores[0].score).toBeCloseTo(0.7405, 4);
    expect(res.scores[1].alternativeId).toBe('A1');
    expect(res.scores[1].score).toBeCloseTo(0.6679, 4);
    expect(res.scores[2].alternativeId).toBe('A3');
    expect(res.scores[2].score).toBeCloseTo(0.1729, 4);
  });

  it('handles identical alternatives (V = 0.5) and all-zero Benefit column without NaN', () => {
    const criteria: LeafCriterion[] = [
      { id: 'C1', code: 'C1', name: 'Rent', type: 'cost', unit: 'IDR' },
      { id: 'C2', code: 'C2', name: 'Bus', type: 'benefit', unit: 'count' },
    ];
    const same: KosAlternative[] = [
      { id: 'A1', code: 'A1', name: 'K1', area: 'Pogung', genderType: 'Campur', notes: '', enabled: true, values: { C1: 1000, C2: 0 } },
      { id: 'A2', code: 'A2', name: 'K2', area: 'Pogung', genderType: 'Campur', notes: '', enabled: true, values: { C1: 1000, C2: 0 } },
    ];
    const res = computeTopsis(same, criteria, { C1: 0.6, C2: 0.4 });
    expect(res.normalizedMatrix[0][1]).toBe(0);
    expect(res.scores.every((s) => s.score === 0.5 && Number.isFinite(s.score))).toBe(true);
  });
});
