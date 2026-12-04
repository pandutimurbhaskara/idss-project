import { describe, it, expect } from 'vitest';
import { DEFAULT_CRITERIA, DEFAULT_ALTERNATIVES, getLeafCriteria } from '../../data/ugmKosDataset';
import { AHP_PRESETS, DEFAULT_PRESET_ID } from '../../data/ahpPresets';
import { validateDssState } from '../validation';

describe('UGM dataset & state validation', () => {
  it('defines 6 Level-1 criteria expanding to 9 leaf criteria (4 under C6)', () => {
    expect(DEFAULT_CRITERIA).toHaveLength(6);
    const leaves = getLeafCriteria(DEFAULT_CRITERIA);
    expect(leaves).toHaveLength(9);
    expect(leaves.filter((l) => l.parentId === 'publicFacilities').map((l) => l.code)).toEqual([
      'C6.1',
      'C6.2',
      'C6.3',
      'C6.4',
    ]);
  });

  it('seeds 8 UGM kos alternatives with valid values for all 9 leaf criteria', () => {
    expect(DEFAULT_ALTERNATIVES).toHaveLength(8);
    const preset = AHP_PRESETS.find((p) => p.id === DEFAULT_PRESET_ID)!;
    const res = validateDssState({
      schemaVersion: 1,
      criteria: DEFAULT_CRITERIA,
      alternatives: DEFAULT_ALTERNATIVES,
      level1Pairs: preset.level1Pairs,
      subPairs: preset.subPairs,
      activePresetId: preset.id,
    });
    expect(res.valid).toBe(true);
    expect(res.errors).toHaveLength(0);
  });

  it('rejects Cost <= 0, missing leaf criterion values, and malformed JSON objects', () => {
    const preset = AHP_PRESETS[0];
    const brokenAlt = {
      ...DEFAULT_ALTERNATIVES[0],
      values: { ...DEFAULT_ALTERNATIVES[0].values, monthlyRent: 0 },
    };
    const resCost = validateDssState({
      schemaVersion: 1,
      criteria: DEFAULT_CRITERIA,
      alternatives: [brokenAlt, ...DEFAULT_ALTERNATIVES.slice(1)],
      level1Pairs: preset.level1Pairs,
      subPairs: preset.subPairs,
      activePresetId: null,
    });
    expect(resCost.valid).toBe(false);
    expect(resCost.errors.some((e) => /cost|monthly rent|greater than 0/i.test(e))).toBe(true);

    const missingVal = { ...DEFAULT_ALTERNATIVES[0], values: { monthlyRent: 1000000 } };
    const resMissing = validateDssState({
      schemaVersion: 1,
      criteria: DEFAULT_CRITERIA,
      alternatives: [missingVal, DEFAULT_ALTERNATIVES[1]],
      level1Pairs: preset.level1Pairs,
      subPairs: preset.subPairs,
      activePresetId: null,
    });
    expect(resMissing.valid).toBe(false);
    expect(validateDssState(null).valid).toBe(false);
    expect(validateDssState({ foo: 'bar' }).valid).toBe(false);
  });

  it('rejects alternatives with missing area/code/notes/enabled/genderType and cross-level duplicate or __ IDs', () => {
    const preset = AHP_PRESETS[0];
    const incompleteAlt = {
      id: 'A1',
      name: 'Broken Kos',
      // missing code, area, notes, enabled, genderType
      values: DEFAULT_ALTERNATIVES[0].values,
    };
    const resIncomplete = validateDssState({
      schemaVersion: 1,
      criteria: DEFAULT_CRITERIA,
      alternatives: [incompleteAlt, DEFAULT_ALTERNATIVES[1]],
      level1Pairs: preset.level1Pairs,
      subPairs: preset.subPairs,
      activePresetId: null,
    });
    expect(resIncomplete.valid).toBe(false);
    expect(resIncomplete.errors.some((e) => /area|code|enabled|genderType/i.test(e))).toBe(true);

    // Cross-level duplicate leaf ID (sub-criterion reusing 'monthlyRent')
    const dupSubCriteria = DEFAULT_CRITERIA.map((c) =>
      c.id === 'publicFacilities'
        ? {
            ...c,
            subCriteria: [
              ...(c.subCriteria ?? []).slice(0, 3),
              { id: 'monthlyRent', code: 'C6.4', name: 'Dup', type: 'benefit' as const, unit: 'count' },
            ],
          }
        : c
    );
    const resDup = validateDssState({
      schemaVersion: 1,
      criteria: dupSubCriteria,
      alternatives: DEFAULT_ALTERNATIVES,
      level1Pairs: preset.level1Pairs,
      subPairs: preset.subPairs,
      activePresetId: null,
    });
    expect(resDup.valid).toBe(false);
    expect(resDup.errors.some((e) => /duplicate/i.test(e))).toBe(true);

    // ID containing '__' delimiter
    const badDelimCriteria = [
      ...DEFAULT_CRITERIA,
      { id: 'bad__id', code: 'C7', name: 'Bad', type: 'benefit' as const, unit: 'score' },
    ];
    const resDelim = validateDssState({
      schemaVersion: 1,
      criteria: badDelimCriteria,
      alternatives: DEFAULT_ALTERNATIVES.map((a) => ({ ...a, values: { ...a.values, bad__id: 5 } })),
      level1Pairs: preset.level1Pairs,
      subPairs: preset.subPairs,
      activePresetId: null,
    });
    expect(resDelim.valid).toBe(false);
    expect(resDelim.errors.some((e) => /__/i.test(e))).toBe(true);
  });
});
