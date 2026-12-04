import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import type {
  AhpRankingResult,
  ComparisonResult,
  Criterion,
  DssState,
  KosAlternative,
  LeafCriterion,
  MultiLevelAhpResult,
  PairwiseMap,
  SawResult,
  SubCriterion,
  TopsisResult,
} from '../types/dss';
import { DEFAULT_ALTERNATIVES, DEFAULT_CRITERIA, getLeafCriteria, pairKey } from '../data/ugmKosDataset';
import { AHP_PRESETS, DEFAULT_PRESET_ID } from '../data/ahpPresets';
import { validateAlternativeValues, validateDssState } from '../engine/validation';
import { computeFullAhp } from '../engine/ahp';
import { computeTopsis } from '../engine/topsis';
import { computeSaw } from '../engine/saw';
import { compareMethods } from '../engine/comparison';

export const STORAGE_KEY = 'ugm-kos-idss:v1';

export type DssAction =
  | { type: 'SET_PRESET'; presetId: string }
  | { type: 'SET_LEVEL1_PAIR'; idA: string; idB: string; value: number }
  | { type: 'SET_SUB_PAIR'; parentId: string; idA: string; idB: string; value: number }
  | { type: 'ADD_ALTERNATIVE'; alternative: KosAlternative }
  | { type: 'UPDATE_ALTERNATIVE'; alternative: KosAlternative }
  | { type: 'DELETE_ALTERNATIVE'; alternativeId: string }
  | { type: 'TOGGLE_ALTERNATIVE'; alternativeId: string }
  | { type: 'ADD_CRITERION'; criterion: Criterion; defaultValue: number }
  | { type: 'UPDATE_CRITERION'; criterionId: string; patch: Partial<Pick<Criterion, 'name' | 'type' | 'unit' | 'description'>> }
  | { type: 'DELETE_CRITERION'; criterionId: string }
  | { type: 'ADD_SUB_CRITERION'; parentId: string; subCriterion: SubCriterion; defaultValue: number }
  | { type: 'UPDATE_SUB_CRITERION'; parentId: string; subCriterionId: string; patch: Partial<Pick<SubCriterion, 'name' | 'unit' | 'description'>> }
  | { type: 'DELETE_SUB_CRITERION'; parentId: string; subCriterionId: string }
  | { type: 'IMPORT_STATE'; state: DssState }
  | { type: 'RESET_DEFAULT' };

export function getNextCriterionCode(criteria: Criterion[]): string {
  const nums = criteria
    .map((c) => {
      const m = /^C(\d+)$/i.exec(c.code.trim());
      return m ? Number(m[1]) : 0;
    })
    .filter((n) => Number.isFinite(n));
  const maxNum = nums.length > 0 ? Math.max(...nums) : 0;
  return `C${maxNum + 1}`;
}

export function getNextSubCriterionCode(parent: Criterion): string {
  const subs = parent.subCriteria ?? [];
  const nums = subs
    .map((s) => {
      const parts = s.code.trim().split('.');
      const last = Number(parts[parts.length - 1]);
      return Number.isFinite(last) ? last : 0;
    });
  const maxNum = nums.length > 0 ? Math.max(...nums) : 0;
  return `${parent.code}.${maxNum + 1}`;
}

export function getNextAlternativeIdAndCode(alternatives: KosAlternative[]): { id: string; code: string } {
  const existingIds = new Set(alternatives.map((a) => a.id));
  const existingCodes = new Set(alternatives.map((a) => a.code));
  const nums = alternatives.flatMap((a) => {
    const out: number[] = [];
    const mCode = /^A(\d+)$/i.exec(a.code.trim());
    const mId = /^A(\d+)$/i.exec(a.id.trim());
    if (mCode) out.push(Number(mCode[1]));
    if (mId) out.push(Number(mId[1]));
    return out;
  });
  let n = (nums.length > 0 ? Math.max(...nums) : 0) + 1;
  while (existingIds.has(`A${n}`) || existingCodes.has(`A${n}`)) {
    n++;
  }
  const token = `A${n}`;
  return { id: token, code: token };
}

export function parseFormNumericValues(
  rawValues: Record<string, string>,
  leafCriteria: LeafCriterion[]
): { values: Record<string, number>; errors: string[] } {
  const values: Record<string, number> = {};
  const errors: string[] = [];

  for (const leaf of leafCriteria) {
    const raw = rawValues[leaf.id];
    if (typeof raw !== 'string' || raw.trim() === '') {
      errors.push(`${leaf.name} (${leaf.code}) is required.`);
      continue;
    }
    const num = Number(raw);
    if (!Number.isFinite(num)) {
      errors.push(`${leaf.name} (${leaf.code}) must be a valid number.`);
      continue;
    }
    values[leaf.id] = num;
  }

  // Run standard range validation on all successfully parsed fields
  const parsedLeaves = leafCriteria.filter((l) => l.id in values);
  errors.push(...validateAlternativeValues(values, parsedLeaves));

  return { values, errors };
}

export function formatConsistencyWarning(hierarchy: MultiLevelAhpResult): string {
  const reasons: string[] = [];
  if (!hierarchy.level1.isConsistent) {
    reasons.push(`CR₁ = ${hierarchy.level1.cr.toFixed(4)} > 0.10`);
  }
  for (const [parentId, sub] of Object.entries(hierarchy.subResults)) {
    if (!sub.isConsistent) {
      reasons.push(`CR₂(${parentId}) = ${sub.cr.toFixed(4)} > 0.10`);
    }
  }
  if (hierarchy.crh2 > 0.1) {
    reasons.push(`CRH₂ = ${hierarchy.crh2.toFixed(4)} > 0.10`);
  }
  if (reasons.length === 0) {
    return `Consistent (CRH₂ = ${hierarchy.crh2.toFixed(4)} ≤ 0.10)`;
  }
  return `Inconsistent AHP judgments (${reasons.join('; ')}; all levels and CRH₂ must be ≤ 0.10).`;
}

function cloneDefaultCriteria(): Criterion[] {
  return DEFAULT_CRITERIA.map((c) => ({
    ...c,
    subCriteria: c.subCriteria ? c.subCriteria.map((s) => ({ ...s })) : undefined,
  }));
}

function cloneDefaultAlternatives(): KosAlternative[] {
  return DEFAULT_ALTERNATIVES.map((a) => ({
    ...a,
    values: { ...a.values },
    coordinates: a.coordinates ? { ...a.coordinates } : undefined,
    scoreNotes: a.scoreNotes ? { ...a.scoreNotes } : undefined,
  }));
}

function hydrateDefaultMetadata(state: DssState): DssState {
  const defaultById = Object.fromEntries(DEFAULT_ALTERNATIVES.map((a) => [a.id, a]));
  return {
    ...state,
    alternatives: state.alternatives.map((alt) => {
      const def = defaultById[alt.id];
      if (!def) return alt;
      return {
        ...alt,
        coordinates: alt.coordinates ?? (def.coordinates ? { ...def.coordinates } : undefined),
        scoreNotes: alt.scoreNotes ?? (def.scoreNotes ? { ...def.scoreNotes } : undefined),
      };
    }),
  };
}

export function createDefaultState(): DssState {
  const preset = AHP_PRESETS.find((p) => p.id === DEFAULT_PRESET_ID) ?? AHP_PRESETS[0];
  return {
    schemaVersion: 1,
    criteria: cloneDefaultCriteria(),
    alternatives: cloneDefaultAlternatives(),
    level1Pairs: { ...preset.level1Pairs },
    subPairs: Object.fromEntries(
      Object.entries(preset.subPairs).map(([k, v]) => [k, { ...v }])
    ),
    activePresetId: preset.id,
  };
}

function prunePairsForRemovedId(pairs: PairwiseMap, removedId: string): PairwiseMap {
  const next: PairwiseMap = {};
  for (const [k, v] of Object.entries(pairs)) {
    const [a, b] = k.split('__');
    if (a !== removedId && b !== removedId) {
      next[k] = v;
    }
  }
  return next;
}

function setPairInMap(pairs: PairwiseMap, idA: string, idB: string, value: number): PairwiseMap {
  const next = { ...pairs };
  const fwd = pairKey(idA, idB);
  const rev = pairKey(idB, idA);
  delete next[rev];
  next[fwd] = value;
  return next;
}

function matchesDefaultHierarchy(criteria: Criterion[]): boolean {
  if (criteria.length !== DEFAULT_CRITERIA.length) return false;
  const defaultIds = new Set(DEFAULT_CRITERIA.map((c) => c.id));
  for (const c of criteria) {
    if (!defaultIds.has(c.id)) return false;
    const def = DEFAULT_CRITERIA.find((d) => d.id === c.id)!;
    const cSubs = c.subCriteria ?? [];
    const dSubs = def.subCriteria ?? [];
    if (cSubs.length !== dSubs.length) return false;
    const dSubIds = new Set(dSubs.map((s) => s.id));
    if (cSubs.some((s) => !dSubIds.has(s.id))) return false;
  }
  return true;
}

function filterPairsForIds(source: PairwiseMap, ids: string[]): PairwiseMap {
  const next: PairwiseMap = {};
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i];
      const b = ids[j];
      const fwd = source[pairKey(a, b)];
      const rev = source[pairKey(b, a)];
      if (typeof fwd === 'number' && Number.isFinite(fwd) && fwd > 0) {
        next[pairKey(a, b)] = fwd;
      } else if (typeof rev === 'number' && Number.isFinite(rev) && rev > 0) {
        next[pairKey(a, b)] = 1 / rev;
      } else {
        next[pairKey(a, b)] = 1;
      }
    }
  }
  return next;
}

export function dssReducer(state: DssState, action: DssAction): DssState {
  switch (action.type) {
    case 'SET_PRESET': {
      const preset = AHP_PRESETS.find((p) => p.id === action.presetId);
      if (!preset) return state;

      const l1Ids = state.criteria.map((c) => c.id);
      const filteredL1 = filterPairsForIds(preset.level1Pairs, l1Ids);

      const filteredSubPairs: Record<string, PairwiseMap> = {};
      for (const c of state.criteria) {
        if (c.subCriteria && c.subCriteria.length > 0) {
          const subIds = c.subCriteria.map((s) => s.id);
          filteredSubPairs[c.id] = filterPairsForIds(preset.subPairs[c.id] ?? {}, subIds);
        }
      }

      return {
        ...state,
        level1Pairs: filteredL1,
        subPairs: filteredSubPairs,
        activePresetId: matchesDefaultHierarchy(state.criteria) ? preset.id : null,
      };
    }

    case 'SET_LEVEL1_PAIR':
      return {
        ...state,
        level1Pairs: setPairInMap(state.level1Pairs, action.idA, action.idB, action.value),
        activePresetId: null,
      };

    case 'SET_SUB_PAIR': {
      const currentSub = state.subPairs[action.parentId] ?? {};
      return {
        ...state,
        subPairs: {
          ...state.subPairs,
          [action.parentId]: setPairInMap(currentSub, action.idA, action.idB, action.value),
        },
        activePresetId: null,
      };
    }

    case 'ADD_ALTERNATIVE':
      return {
        ...state,
        alternatives: [...state.alternatives, action.alternative],
      };

    case 'UPDATE_ALTERNATIVE':
      return {
        ...state,
        alternatives: state.alternatives.map((a) =>
          a.id === action.alternative.id ? action.alternative : a
        ),
      };

    case 'DELETE_ALTERNATIVE':
      return {
        ...state,
        alternatives: state.alternatives.filter((a) => a.id !== action.alternativeId),
      };

    case 'TOGGLE_ALTERNATIVE':
      return {
        ...state,
        alternatives: state.alternatives.map((a) =>
          a.id === action.alternativeId ? { ...a, enabled: !a.enabled } : a
        ),
      };

    case 'ADD_CRITERION': {
      if (state.criteria.length >= 10) return state;
      const newPairs = { ...state.level1Pairs };
      for (const existing of state.criteria) {
        newPairs[pairKey(existing.id, action.criterion.id)] = 1;
      }
      const nextAlternatives = state.alternatives.map((alt) => ({
        ...alt,
        values: {
          ...alt.values,
          [action.criterion.id]: action.defaultValue,
        },
      }));
      return {
        ...state,
        criteria: [...state.criteria, action.criterion],
        alternatives: nextAlternatives,
        level1Pairs: newPairs,
        activePresetId: null,
      };
    }

    case 'UPDATE_CRITERION': {
      const target = state.criteria.find((c) => c.id === action.criterionId);
      if (!target) return state;
      if (action.patch.name !== undefined && !action.patch.name.trim()) {
        return state;
      }
      // Guard switching benefit -> cost when any alternative has <= 0
      if (action.patch.type === 'cost' && target.type !== 'cost') {
        const leafIds = target.subCriteria?.length
          ? target.subCriteria.map((s) => s.id)
          : [target.id];
        const hasNonPositive = state.alternatives.some((alt) =>
          leafIds.some((lid) => (alt.values[lid] ?? 0) <= 0)
        );
        if (hasNonPositive) {
          return state;
        }
      }
      return {
        ...state,
        criteria: state.criteria.map((c) =>
          c.id === action.criterionId
            ? {
                ...c,
                ...action.patch,
                name: action.patch.name !== undefined ? action.patch.name.trim() : c.name,
              }
            : c
        ),
      };
    }

    case 'DELETE_CRITERION': {
      if (state.criteria.length <= 2) return state;
      const target = state.criteria.find((c) => c.id === action.criterionId);
      if (!target) return state;
      const removedLeafIds = target.subCriteria?.length
        ? target.subCriteria.map((s) => s.id)
        : [target.id];

      const nextSubPairs = { ...state.subPairs };
      delete nextSubPairs[action.criterionId];

      return {
        ...state,
        criteria: state.criteria.filter((c) => c.id !== action.criterionId),
        alternatives: state.alternatives.map((alt) => {
          const vals = { ...alt.values };
          for (const lid of removedLeafIds) {
            delete vals[lid];
          }
          return { ...alt, values: vals };
        }),
        level1Pairs: prunePairsForRemovedId(state.level1Pairs, action.criterionId),
        subPairs: nextSubPairs,
        activePresetId: null,
      };
    }

    case 'ADD_SUB_CRITERION': {
      const parent = state.criteria.find((c) => c.id === action.parentId);
      if (!parent || !parent.subCriteria || parent.subCriteria.length >= 8) return state;
      const prevSubPairs = state.subPairs[action.parentId] ?? {};
      const nextParentPairs = { ...prevSubPairs };
      for (const existing of parent.subCriteria) {
        nextParentPairs[pairKey(existing.id, action.subCriterion.id)] = 1;
      }
      return {
        ...state,
        criteria: state.criteria.map((c) =>
          c.id === action.parentId
            ? { ...c, subCriteria: [...(c.subCriteria ?? []), action.subCriterion] }
            : c
        ),
        alternatives: state.alternatives.map((alt) => ({
          ...alt,
          values: { ...alt.values, [action.subCriterion.id]: action.defaultValue },
        })),
        subPairs: {
          ...state.subPairs,
          [action.parentId]: nextParentPairs,
        },
        activePresetId: null,
      };
    }

    case 'UPDATE_SUB_CRITERION': {
      if (action.patch.name !== undefined && !action.patch.name.trim()) {
        return state;
      }
      return {
        ...state,
        criteria: state.criteria.map((c) =>
          c.id === action.parentId && c.subCriteria
            ? {
                ...c,
                subCriteria: c.subCriteria.map((s) =>
                  s.id === action.subCriterionId
                    ? {
                        ...s,
                        ...action.patch,
                        name: action.patch.name !== undefined ? action.patch.name.trim() : s.name,
                      }
                    : s
                ),
              }
            : c
        ),
      };
    }

    case 'DELETE_SUB_CRITERION': {
      const parent = state.criteria.find((c) => c.id === action.parentId);
      if (!parent || !parent.subCriteria || parent.subCriteria.length <= 2) return state;
      const prevSubPairs = state.subPairs[action.parentId] ?? {};
      return {
        ...state,
        criteria: state.criteria.map((c) =>
          c.id === action.parentId
            ? {
                ...c,
                subCriteria: (c.subCriteria ?? []).filter((s) => s.id !== action.subCriterionId),
              }
            : c
        ),
        alternatives: state.alternatives.map((alt) => {
          const vals = { ...alt.values };
          delete vals[action.subCriterionId];
          return { ...alt, values: vals };
        }),
        subPairs: {
          ...state.subPairs,
          [action.parentId]: prunePairsForRemovedId(prevSubPairs, action.subCriterionId),
        },
        activePresetId: null,
      };
    }

    case 'IMPORT_STATE':
      return action.state;

    case 'RESET_DEFAULT':
      return createDefaultState();

    default:
      return state;
  }
}

export function parseImportedState(jsonText: string): { state?: DssState; errors: string[] } {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    const validation = validateDssState(parsed);
    if (!validation.valid) {
      return { errors: validation.errors };
    }
    return { state: parsed as DssState, errors: [] };
  } catch (err) {
    return {
      errors: [`Invalid JSON format: ${err instanceof Error ? err.message : 'parse error'}`],
    };
  }
}

export function loadStateFromStorage(raw: string | null): DssState {
  if (!raw) return createDefaultState();
  const parsed = parseImportedState(raw);
  return parsed.state ? hydrateDefaultMetadata(parsed.state) : createDefaultState();
}

export interface DssDerived {
  leafCriteria: LeafCriterion[];
  enabledAlternatives: KosAlternative[];
  canRank: boolean;
  ahp: {
    hierarchy: MultiLevelAhpResult;
    ranking: AhpRankingResult;
  };
  topsis: TopsisResult | null;
  saw: SawResult | null;
  comparison: ComparisonResult | null;
}

interface DssContextValue {
  state: DssState;
  dispatch: React.Dispatch<DssAction>;
  derived: DssDerived;
  exportJson: () => string;
  importJson: (jsonText: string) => string[];
}

const DssContext = createContext<DssContextValue | null>(null);

export function DssProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(dssReducer, null, () => {
    try {
      return loadStateFromStorage(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      return createDefaultState();
    }
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore storage quota or private-mode errors gracefully
      }
    }, 150);
    return () => window.clearTimeout(timer);
  }, [state]);

  const derived = useMemo<DssDerived>(() => {
    const leafCriteria = getLeafCriteria(state.criteria);
    const enabledAlternatives = state.alternatives.filter((a) => a.enabled);
    const canRank = enabledAlternatives.length >= 2 && state.criteria.length >= 2;
    const ahp = computeFullAhp(
      enabledAlternatives,
      state.criteria,
      state.level1Pairs,
      state.subPairs
    );

    if (!canRank) {
      return {
        leafCriteria,
        enabledAlternatives,
        canRank,
        ahp,
        topsis: null,
        saw: null,
        comparison: null,
      };
    }

    const topsis = computeTopsis(enabledAlternatives, leafCriteria, ahp.hierarchy.globalLeafWeights);
    const saw = computeSaw(enabledAlternatives, leafCriteria, ahp.hierarchy.globalLeafWeights);
    const comparison = compareMethods(enabledAlternatives, ahp.ranking, topsis, saw);

    return {
      leafCriteria,
      enabledAlternatives,
      canRank,
      ahp,
      topsis,
      saw,
      comparison,
    };
  }, [state]);

  const exportJson = () => JSON.stringify(state, null, 2);

  const importJson = (jsonText: string): string[] => {
    const res = parseImportedState(jsonText);
    if (res.state) {
      dispatch({ type: 'IMPORT_STATE', state: res.state });
    }
    return res.errors;
  };

  const value = useMemo(
    () => ({ state, dispatch, derived, exportJson, importJson }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state, derived]
  );

  return <DssContext.Provider value={value}>{children}</DssContext.Provider>;
}

export function useDss(): DssContextValue {
  const ctx = useContext(DssContext);
  if (!ctx) {
    throw new Error('useDss must be used within a DssProvider');
  }
  return ctx;
}
