import { describe, it, expect } from 'vitest';
import {
  createDefaultState,
  dssReducer,
  loadStateFromStorage,
  parseImportedState,
} from '../useDssStore';
import { computeMultiLevelAhp } from '../../engine/ahp';

describe('DSS state reducer & persistence', () => {
  it('falls back cleanly to default UGM state when localStorage is corrupted', () => {
    const fallback = loadStateFromStorage('{broken-json');
    expect(fallback.alternatives).toHaveLength(8);
    expect(fallback.criteria).toHaveLength(6);
  });

  it('adds and deletes a Level-1 criterion while maintaining clean pairwise keys and valid AHP math', () => {
    const s0 = createDefaultState();
    const s1 = dssReducer(s0, {
      type: 'ADD_CRITERION',
      criterion: { id: 'wifiSpeed', code: 'C7', name: 'Wi-Fi Speed', type: 'benefit', unit: 'Mbps' },
      defaultValue: 50,
    });
    expect(s1.criteria).toHaveLength(7);
    expect(s1.alternatives.every((a) => a.values.wifiSpeed === 50)).toBe(true);
    const ahpAdded = computeMultiLevelAhp(s1.criteria, s1.level1Pairs, s1.subPairs);
    expect(Object.values(ahpAdded.globalLeafWeights).every(Number.isFinite)).toBe(true);

    const s2 = dssReducer(s1, { type: 'DELETE_CRITERION', criterionId: 'wifiSpeed' });
    expect(s2.criteria).toHaveLength(6);
    expect(Object.keys(s2.level1Pairs).some((k) => k.includes('wifiSpeed'))).toBe(false);
    expect(s2.alternatives.every((a) => !('wifiSpeed' in a.values))).toBe(true);
  });

  it('rejects malformed JSON import with descriptive errors and accepts valid exported JSON', () => {
    expect(parseImportedState('not-json').errors.length).toBeGreaterThan(0);
    const validJson = JSON.stringify(createDefaultState());
    const ok = parseImportedState(validJson);
    expect(ok.errors).toHaveLength(0);
    expect(ok.state?.alternatives).toHaveLength(8);
  });
});
