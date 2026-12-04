import { describe, it, expect } from 'vitest';
import {
  createDefaultState,
  dssReducer,
  loadStateFromStorage,
  parseImportedState,
  getNextCriterionCode,
  getNextSubCriterionCode,
  getNextAlternativeIdAndCode,
  parseFormNumericValues,
  formatConsistencyWarning,
} from '../useDssStore';
import { computeMultiLevelAhp } from '../../engine/ahp';
import { getLeafCriteria } from '../../data/ugmKosDataset';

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

  it('prunes stale keys when applying a preset after deleting C6 and guards benefit->cost switch with zero values', () => {
    const s0 = createDefaultState();
    const withoutC6 = dssReducer(s0, { type: 'DELETE_CRITERION', criterionId: 'publicFacilities' });
    const afterPreset = dssReducer(withoutC6, { type: 'SET_PRESET', presetId: 'budget' });

    expect(Object.keys(afterPreset.level1Pairs).some((k) => k.includes('publicFacilities'))).toBe(false);
    expect('publicFacilities' in afterPreset.subPairs).toBe(false);
    expect(afterPreset.activePresetId).toBeNull();

    // Switching benefit -> cost must be blocked if any alternative holds 0 for that criterion
    const withZeroRoom = {
      ...s0,
      alternatives: s0.alternatives.map((a, idx) =>
        idx === 0 ? { ...a, values: { ...a.values, roomSize: 0 } } : a
      ),
    };
    const blocked = dssReducer(withZeroRoom, {
      type: 'UPDATE_CRITERION',
      criterionId: 'roomSize',
      patch: { type: 'cost' },
    });
    expect(blocked.criteria.find((c) => c.id === 'roomSize')?.type).toBe('benefit');

    // Editing a sub-criterion name/unit works
    const subUpdated = dssReducer(s0, {
      type: 'UPDATE_SUB_CRITERION',
      parentId: 'publicFacilities',
      subCriterionId: 'busStops',
      patch: { name: 'Trans Jogja Stops', unit: 'stops (500m)' },
    });
    const bus = subUpdated.criteria
      .find((c) => c.id === 'publicFacilities')
      ?.subCriteria?.find((s) => s.id === 'busStops');
    expect(bus?.name).toBe('Trans Jogja Stops');
    expect(bus?.unit).toBe('stops (500m)');
  });

  it('generates collision-free codes/IDs, rejects blank Benefit inputs, and formats accurate CR warnings', () => {
    const s0 = createDefaultState();
    const withoutC2 = dssReducer(s0, { type: 'DELETE_CRITERION', criterionId: 'distanceToUgm' });
    expect(getNextCriterionCode(withoutC2.criteria)).toBe('C7');

    const withoutSub2 = dssReducer(s0, {
      type: 'DELETE_SUB_CRITERION',
      parentId: 'publicFacilities',
      subCriterionId: 'healthFacilities',
    });
    const c6 = withoutSub2.criteria.find((c) => c.id === 'publicFacilities')!;
    expect(getNextSubCriterionCode(c6)).toBe('C6.5');

    // Imported dataset where id='A1' has code='K1': next generated id/code must not collide with 'A1'
    const importedAlts = [{ ...s0.alternatives[0], id: 'A1', code: 'K1' }];
    const nextAlt = getNextAlternativeIdAndCode(importedAlts);
    expect(nextAlt.id).not.toBe('A1');
    expect(nextAlt.code).not.toBe('K1');

    // Blank Benefit input must produce an error instead of silently coercing to 0
    const leaves = getLeafCriteria(s0.criteria);
    const rawValues = Object.fromEntries(leaves.map((l) => [l.id, '5']));
    rawValues.facilities = '   ';
    const parsed = parseFormNumericValues(rawValues, leaves);
    expect(parsed.errors.some((e) => /facilities/i.test(e))).toBe(true);

    // Consistency warning must not falsely say "CRH2 > 0.10" when CR1 > 0.10 and CRH2 <= 0.10
    const baseAhp = computeMultiLevelAhp(s0.criteria, s0.level1Pairs, s0.subPairs);
    const fakeFailedL1 = {
      ...baseAhp,
      level1: { ...baseAhp.level1, cr: 0.125, isConsistent: false },
      crh2: 0.082,
      isHierarchyConsistent: false,
    };
    const msg = formatConsistencyWarning(fakeFailedL1);
    expect(msg).toContain('CR₁ = 0.1250 > 0.10');
    expect(msg).not.toContain('CRH₂ = 0.0820 > 0.10');
  });
});
