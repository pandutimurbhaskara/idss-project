# UGM Student Accommodation IDSS (AHP + TOPSIS + SAW) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a frontend-only React + TypeScript web Decision Support System (SPK/DSS) for ranking student accommodations (*kos*) near Universitas Gadjah Mada using Multi-Level AHP, TOPSIS, and SAW with step-by-step calculation transparency, comparison charts, and What-If sensitivity analysis.

**Architecture:** Pure, deterministic TypeScript calculation engines (`src/engine/`) implement the exact UGM IDSS slide formulas for Multi-Level AHP (including $CRH_2$), TOPSIS, SAW, and Spearman/sensitivity comparison, isolated from React state (`src/store/`) and 5 guided workspace tabs (`src/components/`). State holds only raw user inputs persisted to versioned `localStorage` (plus JSON import/export), while all matrices and rankings are derived via `useMemo`.

**Tech Stack:** Vite, React 19, TypeScript, Tailwind CSS v4, Recharts, Lucide React, Vitest.

**Spec:** [2026-12-04-ugm-kos-idss-design.md](file:///Users/pandu/coolyeah/IDSS/project/docs/superpowers/specs/2026-12-04-ugm-kos-idss-design.md)

## Global Constraints

- Frontend-only Vite + React 19 + TypeScript + Tailwind CSS v4 app; must work 100% offline with zero external API or map-tile dependencies.
- UI language is English with standard IDSS terminology (`AHP`, `TOPSIS`, `SAW`, `Benefit`, `Cost`, `CR`, `CRH2`) and realistic Indonesian UGM *kos* names/areas.
- All math engines live in `src/engine/` with zero React imports and retain full IEEE-754 precision internally (display formatted to 4 decimal places for matrices).
- Exact formulas from `IDSS_UAS_Combined_A4_2up.pdf`: AHP column-sum normalization + row-average priority vector + Slide 28–29 $CIH_2 = CR_1 + (X_1 \cdot CR_2)$, $RIH_2 = RI_1 + (X_1 \cdot RI_2)$, $CRH_2 = CIH_2 / RIH_2$; TOPSIS Euclidean vector normalization; SAW linear normalization ($x/\max$ Benefit, $\min/x$ Cost).
- Cost criteria require finite values strictly `> 0`; Benefit criteria allow finite values `≥ 0`; pairwise comparisons are in `[1/9, 9]`; minimum 2 enabled alternatives and 2 Level-1 criteria to rank.
- `localStorage` key `ugm-kos-idss:v1` with `schemaVersion: 1`.

## Review Focus

- **Adding/deleting criteria mutates pairwise maps:** Adding a criterion must initialize neutral `1` pairwise entries and default alternative values; deleting must prune stale keys without breaking AHP/TOPSIS/SAW (tested in Task 5).
- **All-zero Benefit column (e.g., 0 bus stops across all enabled kos):** Must yield equal priority `1/m` in AHP and `0` in TOPSIS/SAW normalization with zero `NaN`/`Infinity` (tested in Tasks 2 & 3).
- **Identical alternatives (zero Euclidean distance & constant ranks):** TOPSIS must return `V_i = 0.5` when `D+ + D- = 0`, and Spearman `ρ` must return `0` (not `NaN`) on constant rank vectors (tested in Tasks 3 & 4).
- **Sensitivity slider pinned to 100% then dragged back down:** Redistributing remaining weight when other weights sum to `0` must split evenly across siblings instead of dividing `0/0` into `NaN` (tested in Task 4).
- **Corrupted `localStorage` or malformed JSON import (missing leaf criterion value or Cost `<= 0`):** Import validator must reject with specific error messages; storage loader must safely fall back to defaults (tested in Tasks 1 & 5).

---

## File Structure

```text
package.json, vite.config.ts, tsconfig.json, index.html
src/
├── main.tsx, App.tsx, index.css
├── types/dss.ts                         # Domain, state, and engine result interfaces
├── data/
│   ├── ugmKosDataset.ts                 # 6 Level-1 criteria (4 C6 sub-criteria) + 8 UGM kos
│   └── ahpPresets.ts                    # 3 consistent AHP presets (Balanced, Budget, Proximity)
├── engine/
│   ├── validation.ts                    # Input & JSON import validation
│   ├── ahp.ts                           # Multi-level AHP weights, CR/CRH2, offender hint, ranking
│   ├── topsis.ts                        # 5-step TOPSIS engine
│   ├── saw.ts                           # Linear normalization + SAW engine
│   ├── comparison.ts                    # Ranks, Spearman ρ, consensus, What-If sensitivity
│   └── __tests__/
│       ├── dataset.test.ts
│       ├── ahp.test.ts
│       ├── topsis.test.ts
│       ├── saw.test.ts
│       └── comparison.test.ts
├── store/
│   ├── useDssStore.tsx                  # Reducer, Context provider, localStorage, JSON export/import
│   └── __tests__/useDssStore.test.ts
└── components/
    ├── layout/
    │   ├── AppShell.tsx                 # Sidebar navigation + main content container
    │   └── TopStatusBar.tsx             # CRH2 badge, active kos count, preset, import/export, reset
    ├── shared/
    │   ├── MatrixTable.tsx              # Monospace tabular-nums matrix renderer
    │   ├── FormulaBanner.tsx            # Compact slide-formula callout
    │   └── RankBadge.tsx                # Medal/rank pill component
    ├── catalog/
    │   ├── KosCatalogView.tsx           # Tab 1: KPI cards, filterable kos table, CRUD triggers
    │   ├── KosFormModal.tsx             # Add/Edit kos with 9 leaf fields + validation
    │   └── CriteriaManagerModal.tsx     # Add/Edit/Delete Level-1 criteria & C6 sub-criteria
    ├── ahp/
    │   ├── AhpView.tsx                  # Tab 2 container (L1 + L2 + hierarchy + AHP ranking)
    │   ├── PairwiseSliderList.tsx       # Saaty 1–9 interactive sliders
    │   ├── PairwiseMatrixView.tsx       # Reciprocal matrix grid editor
    │   ├── ConsistencyCard.tsx          # λmax, CI, RI, CR/CRH2 + offender fix button
    │   └── HierarchyTreeCard.tsx        # Visual 3-level weight tree
    ├── topsis/TopsisView.tsx            # Tab 3: 5-step TOPSIS breakdown + bar chart
    ├── saw/SawView.tsx                  # Tab 4: SAW normalization + contributions + bar chart
    └── comparison/
        ├── ComparisonView.tsx           # Tab 5: Consensus, Spearman ρ, side-by-side table, charts
        ├── SensitivityLab.tsx           # Live What-If sliders + rank-reversal indicators
        └── PrintReportView.tsx          # Print-ready academic summary layout
```

---

### Task 1: Project Scaffolding, Domain Types, UGM Dataset & Validation

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/index.css`, `src/main.tsx`, `src/App.tsx`
- Create: `src/types/dss.ts`
- Create: `src/data/ugmKosDataset.ts`
- Create: `src/data/ahpPresets.ts`
- Create: `src/engine/validation.ts`
- Test: `src/engine/__tests__/dataset.test.ts`

**Interfaces:**
- Consumes: none (root task)
- Produces:
  - `src/types/dss.ts`: `CriterionType = 'benefit' | 'cost'`, `SubCriterion`, `Criterion`, `LeafCriterion`, `KosAlternative`, `GenderType = 'Putra' | 'Putri' | 'Campur'`, `PairwiseMap = Record<string, number>`, `AhpPreset`, `DssState`, `ValidationResult`, plus engine result interfaces (`AhpMatrixResult`, `MultiLevelAhpResult`, `AhpRankingResult`, `TopsisResult`, `SawResult`, `ComparisonResult`, `SensitivityResult`)
  - `src/data/ugmKosDataset.ts`: `DEFAULT_CRITERIA: Criterion[]`, `DEFAULT_ALTERNATIVES: KosAlternative[]`, `getLeafCriteria(criteria: Criterion[]): LeafCriterion[]`, `pairKey(idA: string, idB: string): string`
  - `src/data/ahpPresets.ts`: `AHP_PRESETS: AhpPreset[]`, `DEFAULT_PRESET_ID = 'balanced'`
  - `src/engine/validation.ts`: `validateDssState(state: unknown): ValidationResult`, `validateAlternativeValues(values: Record<string, number>, leafCriteria: LeafCriterion[]): string[]`

- [ ] **Step 1: Scaffold Vite + React + TypeScript + Tailwind v4 + Vitest**

Initialize `package.json`, `vite.config.ts` (with `@tailwindcss/vite` and Vitest config), `tsconfig.json`, `index.html`, minimal `src/index.css` (`@import "tailwindcss";`), `src/main.tsx`, and placeholder `src/App.tsx`. Install dependencies: `react`, `react-dom`, `lucide-react`, `recharts`, and devDependencies: `vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`, `@types/react-dom`, `tailwindcss`, `@tailwindcss/vite`, `vitest`.

Run: `npm install`
Expected: Exit code 0 with `node_modules/` installed.

- [ ] **Step 2: Create domain and engine interfaces in `src/types/dss.ts`**

Define all shared types listed in **Interfaces** above so Tasks 2–9 share one canonical contract. Include `schemaVersion: 1` on `DssState`, `subPairs: Record<string, PairwiseMap>` keyed by parent criterion ID (e.g. `'publicFacilities'`), and `InconsistencyHint { idA: string; idB: string; currentValue: number; suggestedValue: number; deviationRatio: number }`.

- [ ] **Step 3: Write the failing dataset & validation tests in `src/engine/__tests__/dataset.test.ts`**

```ts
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
      'C6.1', 'C6.2', 'C6.3', 'C6.4',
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
});
```

- [ ] **Step 4: Run test to verify it fails**

Run: `npx vitest run src/engine/__tests__/dataset.test.ts`
Expected: FAIL (missing modules `ugmKosDataset`, `ahpPresets`, `validation`).

- [ ] **Step 5: Implement `src/data/ugmKosDataset.ts`, `src/data/ahpPresets.ts`, and `src/engine/validation.ts`**

- `ugmKosDataset.ts`: Populate the exact 6 criteria with IDs `'monthlyRent'` (`C1`), `'distanceToUgm'` (`C2`), `'roomSize'` (`C3`), `'facilities'` (`C4`), `'security'` (`C5`), `'publicFacilities'` (`C6`, sub-criteria IDs `'busStops'` `C6.1`, `'healthFacilities'` `C6.2`, `'masjidNearby'` `C6.3`, `'warungNearby'` `C6.4`) and 8 *kos* alternatives with IDs `'A1'` through `'A8'` matching Spec Section 2.1–2.2, plus `getLeafCriteria` and `pairKey`.
- `ahpPresets.ts`: Populate the 3 presets (`balanced`, `budget`, `proximity-comfort`) using Saaty 1–9 values designed to be consistent (`CR1, CR2, CRH2 < 0.05` — verified in Task 2).
- `validation.ts`: Implement `validateAlternativeValues` and `validateDssState` checking schema version, `criteria.length >= 2`, Cost `> 0`, Benefit `>= 0`, finite pairwise entries in `[1/9, 9]`, and all leaf criterion keys present on every alternative.

- [ ] **Step 6: Run test to verify it passes**

Run: `npx vitest run src/engine/__tests__/dataset.test.ts`
Expected: PASS (3/3 tests passing).

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json vite.config.ts tsconfig.json index.html src/
git commit -m "feat: scaffold Vite React TS project with UGM kos dataset and schema validation"
```

---

### Task 2: Multi-Level AHP Engine & Slide Golden Tests

**Files:**
- Create: `src/engine/ahp.ts`
- Test: `src/engine/__tests__/ahp.test.ts`

**Interfaces:**
- Consumes: `Criterion`, `LeafCriterion`, `KosAlternative`, `PairwiseMap`, `AhpMatrixResult`, `MultiLevelAhpResult`, `AhpRankingResult`, `InconsistencyHint` from `src/types/dss.ts`; `getLeafCriteria`, `pairKey`, `DEFAULT_CRITERIA` from `src/data/ugmKosDataset.ts`; `AHP_PRESETS` from `src/data/ahpPresets.ts`
- Produces (`src/engine/ahp.ts`):
  - `SAATY_RI: Record<number, number>` (n=1..15)
  - `SAATY_SCALE: number[]` (`[1/9, 1/8, ..., 1/2, 1, 2, ..., 9]`)
  - `buildPairwiseMatrix(ids: string[], pairs: PairwiseMap): number[][]`
  - `computeAhpMatrix(ids: string[], pairs: PairwiseMap): AhpMatrixResult`
  - `computeMultiLevelAhp(criteria: Criterion[], level1Pairs: PairwiseMap, subPairs: Record<string, PairwiseMap>): MultiLevelAhpResult`
  - `computeQuantitativeAlternativePriorities(alternatives: KosAlternative[], leafCriteria: LeafCriterion[]): number[][]` (shape `[m][L]`)
  - `synthesizeAhpRanking(alternativeIds: string[], priorityMatrix: number[][], globalWeights: number[]): AhpRankingResult`
  - `computeFullAhp(alternatives: KosAlternative[], criteria: Criterion[], level1Pairs: PairwiseMap, subPairs: Record<string, PairwiseMap>): { hierarchy: MultiLevelAhpResult; ranking: AhpRankingResult }`

- [ ] **Step 1: Write the failing AHP tests in `src/engine/__tests__/ahp.test.ts`**

```ts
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
        id: 'Model', code: 'C1', name: 'Model', type: 'benefit', unit: 'score',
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
    expect(res.subResults.Model.cr).toBeCloseTo(0.034, 2);
    expect(res.cih2).toBeCloseTo(0.027, 2);
    expect(res.rih2).toBeCloseTo(0.766, 2);
    expect(res.crh2).toBeCloseTo(0.035, 2);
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

    // Cost inverse normalization + all-zero Benefit column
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/engine/__tests__/ahp.test.ts`
Expected: FAIL (missing `../ahp`).

- [ ] **Step 3: Implement `src/engine/ahp.ts`**

Implement the exact formulas from Spec Section 3.1:
- `buildPairwiseMatrix` reads `pairs[pairKey(idA, idB)] ?? (1 / pairs[pairKey(idB, idA)]) ?? 1`.
- `computeAhpMatrix` computes column sums, `normalizedMatrix`, `priorityVector` (row averages), `weightedSumVector` ($Ax$), `lambdaMax`, `ci`, `ri`, `cr`, `isConsistent = cr <= 0.1`, and `topInconsistentPair` (maximum multiplicative deviation from `X_i / X_j` with closest `SAATY_SCALE` suggestion).
- `computeMultiLevelAhp` computes Level-1, Level-2 for each criterion with `subCriteria?.length`, `globalLeafWeights`, `cih2`, `rih2`, `crh2`, and `isHierarchyConsistent = level1.isConsistent && allSubConsistent && crh2 <= 0.1`.
- `computeQuantitativeAlternativePriorities` and `synthesizeAhpRanking` compute Benefit (`x / sum`, or `1/m` if `sum === 0`) and Cost (`(1/x) / sum(1/x)`) priorities and sort scores descending.
- If any preset in `src/data/ahpPresets.ts` fails `CR < 0.10`, tune its Saaty entries until all 3 presets pass `< 0.05`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/engine/__tests__/ahp.test.ts`
Expected: PASS (4/4 tests passing).

- [ ] **Step 5: Commit**

```bash
git add src/engine/ahp.ts src/engine/__tests__/ahp.test.ts src/data/ahpPresets.ts
git commit -m "feat: implement multi-level AHP engine verified against IDSS 09 slide cases"
```

---

### Task 3: TOPSIS & SAW Engines + Slide Golden Tests

**Files:**
- Create: `src/engine/topsis.ts`
- Create: `src/engine/saw.ts`
- Test: `src/engine/__tests__/topsis.test.ts`
- Test: `src/engine/__tests__/saw.test.ts`

**Interfaces:**
- Consumes: `KosAlternative`, `LeafCriterion`, `TopsisResult`, `SawResult` from `src/types/dss.ts`
- Produces:
  - `src/engine/topsis.ts`: `computeTopsis(alternatives: KosAlternative[], leafCriteria: LeafCriterion[], weights: Record<string, number>): TopsisResult`
  - `src/engine/saw.ts`: `computeSaw(alternatives: KosAlternative[], leafCriteria: LeafCriterion[], weights: Record<string, number>): SawResult`

- [ ] **Step 1: Write the failing TOPSIS & SAW tests**

In `src/engine/__tests__/topsis.test.ts`:
```ts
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
      { id: 'A1', code: 'A1', name: 'Ngemplak', area: 'DIY', genderType: 'Campur', notes: '', enabled: true, values: { C1: 0.75, C2: 2000, C3: 18, C4: 50, C5: 500 } },
      { id: 'A2', code: 'A2', name: 'Kalasan', area: 'DIY', genderType: 'Campur', notes: '', enabled: true, values: { C1: 0.50, C2: 1500, C3: 20, C4: 40, C5: 450 } },
      { id: 'A3', code: 'A3', name: 'Kota Gedhe', area: 'DIY', genderType: 'Campur', notes: '', enabled: true, values: { C1: 0.90, C2: 2050, C3: 35, C4: 35, C5: 800 } },
    ];
    const weights = { C1: 5, C2: 3, C3: 4, C4: 4, C5: 2 };
    const res = computeTopsis(alts, criteria, weights);

    expect(res.idealPositive[0]).toBeCloseTo(1.9627, 4);
    expect(res.idealNegative[0]).toBeCloseTo(3.5328, 4); // verified Slide 28 fix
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
```

In `src/engine/__tests__/saw.test.ts`:
```ts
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
    // A1: 0.4*(1000/1000) + 0.4*(5/10) + 0.2*0 = 0.60
    // A2: 0.4*(1000/2000) + 0.4*(10/10) + 0.2*0 = 0.60
    expect(res.normalizedMatrix[0]).toEqual([1, 0.5, 0]);
    expect(res.normalizedMatrix[1]).toEqual([0.5, 1, 0]);
    expect(res.scores[0].score).toBeCloseTo(0.6, 6);
    expect(res.scores[1].score).toBeCloseTo(0.6, 6);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/engine/__tests__/topsis.test.ts src/engine/__tests__/saw.test.ts`
Expected: FAIL (missing `../topsis` and `../saw`).

- [ ] **Step 3: Implement `src/engine/topsis.ts` and `src/engine/saw.ts`**

Follow Spec Sections 3.2 and 3.3 verbatim, returning all intermediate matrices (`decisionMatrix`, `columnNorms` / `columnExtremes`, `normalizedMatrix`, `weightedMatrix`, `idealPositive`, `idealNegative`, `distancePositive`, `distanceNegative`, and sorted `scores` with `rank`) so Tabs 3 & 4 can display every calculation step cleanly.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/engine/__tests__/topsis.test.ts src/engine/__tests__/saw.test.ts`
Expected: PASS (3/3 tests passing).

- [ ] **Step 5: Commit**

```bash
git add src/engine/topsis.ts src/engine/saw.ts src/engine/__tests__/topsis.test.ts src/engine/__tests__/saw.test.ts
git commit -m "feat: implement TOPSIS and SAW engines with IDSS 08 golden tests"
```

---

### Task 4: Method Comparison & What-If Sensitivity Engine

**Files:**
- Create: `src/engine/comparison.ts`
- Test: `src/engine/__tests__/comparison.test.ts`

**Interfaces:**
- Consumes: `KosAlternative`, `Criterion`, `LeafCriterion`, `AhpRankingResult`, `TopsisResult`, `SawResult`, `MultiLevelAhpResult`, `ComparisonResult`, `SensitivityResult` from `src/types/dss.ts`; `computeQuantitativeAlternativePriorities`, `synthesizeAhpRanking` from `src/engine/ahp.ts`; `computeTopsis` from `src/engine/topsis.ts`; `computeSaw` from `src/engine/saw.ts`
- Produces (`src/engine/comparison.ts`):
  - `assignCompetitionRanks(scores: { alternativeId: string; score: number }[]): Record<string, number>`
  - `assignAverageRanks(scores: { alternativeId: string; score: number }[]): Record<string, number>`
  - `computeSpearmanRho(ranksA: Record<string, number>, ranksB: Record<string, number>, ids: string[]): number`
  - `compareMethods(alternatives: KosAlternative[], ahp: AhpRankingResult, topsis: TopsisResult, saw: SawResult): ComparisonResult`
  - `redistributeLevel1Weights(current: Record<string, number>, changedId: string, newWeight: number): Record<string, number>`
  - `runSensitivityScenario(alternatives: KosAlternative[], criteria: Criterion[], baselineHierarchy: MultiLevelAhpResult, level1Weights: Record<string, number>, baselineComparison: ComparisonResult): SensitivityResult`

- [ ] **Step 1: Write the failing comparison & sensitivity tests in `src/engine/__tests__/comparison.test.ts`**

```ts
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
      DEFAULT_ALTERNATIVES, DEFAULT_CRITERIA, preset.level1Pairs, preset.subPairs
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
    expect(sens.comparison.topPicks.saw).toBe('A7'); // cheapest Blimbingsari rises to #1 under 85% rent
    expect(sens.anyTopPickChanged).toBe(
      sens.comparison.topPicks.ahp !== cmp.topPicks.ahp ||
      sens.comparison.topPicks.topsis !== cmp.topPicks.topsis ||
      sens.comparison.topPicks.saw !== cmp.topPicks.saw
    );
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/engine/__tests__/comparison.test.ts`
Expected: FAIL (missing `../comparison`).

- [ ] **Step 3: Implement `src/engine/comparison.ts`**

- Use exact Pearson correlation over `assignAverageRanks` vectors in `computeSpearmanRho` (returning `0` when variance of either vector is `0`).
- In `redistributeLevel1Weights`, clamp `newWeight` to `[0, 1]`; let `remaining = 1 - newWeight`; if `otherSum > 0`, scale siblings by `remaining / otherSum`; otherwise divide `remaining / otherIds.length`.
- In `runSensitivityScenario`, multiply `level1Weights[c.id]` by local sub-weights from `baselineHierarchy.subResults[c.id]` for parent criteria to form temporary `globalLeafWeights`, then compute AHP, TOPSIS, SAW, and rank-change flags.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/engine/__tests__/comparison.test.ts`
Expected: PASS (3/3 tests passing).

- [ ] **Step 5: Commit**

```bash
git add src/engine/comparison.ts src/engine/__tests__/comparison.test.ts
git commit -m "feat: implement method comparison, Spearman correlation, and What-If sensitivity engine"
```

---

### Task 5: State Store, Persistence, App Shell & Shared UI Primitives

**Files:**
- Create: `src/store/useDssStore.tsx`
- Create: `src/components/layout/AppShell.tsx`
- Create: `src/components/layout/TopStatusBar.tsx`
- Create: `src/components/shared/MatrixTable.tsx`
- Create: `src/components/shared/FormulaBanner.tsx`
- Create: `src/components/shared/RankBadge.tsx`
- Modify: `src/App.tsx`, `src/index.css`
- Test: `src/store/__tests__/useDssStore.test.ts`

**Interfaces:**
- Consumes: `DssState`, `Criterion`, `SubCriterion`, `KosAlternative` from `src/types/dss.ts`; `DEFAULT_CRITERIA`, `DEFAULT_ALTERNATIVES`, `getLeafCriteria`, `pairKey` from `src/data/ugmKosDataset.ts`; `AHP_PRESETS`, `DEFAULT_PRESET_ID` from `src/data/ahpPresets.ts`; `validateDssState` from `src/engine/validation.ts`; `computeFullAhp`, `computeTopsis`, `computeSaw`, `compareMethods`
- Produces:
  - `src/store/useDssStore.tsx`: `STORAGE_KEY = 'ugm-kos-idss:v1'`, `createDefaultState(): DssState`, `dssReducer(state: DssState, action: DssAction): DssState`, `loadStateFromStorage(raw: string | null): DssState`, `parseImportedState(jsonText: string): { state?: DssState; errors: string[] }`, `DssProvider`, `useDss()` (returns `{ state, dispatch, derived, exportJson, importJson }`)
  - `src/components/shared/MatrixTable.tsx`: `MatrixTable` props `{ rowHeaders: string[]; colHeaders: string[]; values: number[][]; footerRows?: { label: string; values: (number | string)[] }[]; decimals?: number; highlightMaxPerRow?: boolean }`
  - `src/components/shared/FormulaBanner.tsx`: `FormulaBanner` props `{ title: string; formula: string; slideRef: string; description?: string }`
  - `src/components/shared/RankBadge.tsx`: `RankBadge` props `{ rank: number; compact?: boolean }`

- [ ] **Step 1: Write the failing store/reducer tests in `src/store/__tests__/useDssStore.test.ts`**

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/store/__tests__/useDssStore.test.ts`
Expected: FAIL (missing `../useDssStore`).

- [ ] **Step 3: Implement `src/store/useDssStore.tsx`**

Implement `DssAction` union covering: `SET_PRESET`, `SET_LEVEL1_PAIR`, `SET_SUB_PAIR`, `ADD_ALTERNATIVE`, `UPDATE_ALTERNATIVE`, `DELETE_ALTERNATIVE`, `TOGGLE_ALTERNATIVE`, `ADD_CRITERION`, `UPDATE_CRITERION`, `DELETE_CRITERION`, `ADD_SUB_CRITERION`, `DELETE_SUB_CRITERION`, `IMPORT_STATE`, `RESET_DEFAULT`.
Derive `leafCriteria`, `enabledAlternatives`, `canRank` (`enabledAlternatives.length >= 2 && state.criteria.length >= 2`), `ahp` (`hierarchy` + `ranking`), `topsis`, `saw`, and `comparison` inside `useMemo` in `DssProvider`. Auto-persist to `localStorage` (`ugm-kos-idss:v1`).

- [ ] **Step 4: Run store test to verify it passes**

Run: `npx vitest run src/store/__tests__/useDssStore.test.ts`
Expected: PASS (3/3 tests passing).

- [ ] **Step 5: Implement `AppShell`, `TopStatusBar`, shared UI primitives (`MatrixTable`, `FormulaBanner`, `RankBadge`), and wire `src/App.tsx`**

Style with the crisp academic-studio theme (UGM navy `#0F2A4A`, gold `#C99700`, clean slate surfaces, `tabular-nums` monospace matrices). Sidebar navigates between 5 tabs (`catalog`, `ahp`, `topsis`, `saw`, `comparison`); TopStatusBar shows live `CRH2` status badge, active *kos* count, preset selector, JSON Import/Export triggers, and Reset button.

- [ ] **Step 6: Verify build passes**

Run: `npm run build`
Expected: Exit code 0 with zero TypeScript or Vite errors.

- [ ] **Step 7: Commit**

```bash
git add src/store/ src/components/layout/ src/components/shared/ src/App.tsx src/index.css
git commit -m "feat: add DSS state store, persistence, AppShell, and shared UI primitives"
```

---

### Task 6: Tab 1 — Kos & Criteria Catalog View

**Files:**
- Create: `src/components/catalog/KosCatalogView.tsx`
- Create: `src/components/catalog/KosFormModal.tsx`
- Create: `src/components/catalog/CriteriaManagerModal.tsx`
- Modify: `src/App.tsx` (mount `KosCatalogView` on `'catalog'` tab)

**Interfaces:**
- Consumes: `useDss()` from `src/store/useDssStore.tsx`; `validateAlternativeValues` from `src/engine/validation.ts`; `RankBadge` from `src/components/shared/RankBadge.tsx`
- Produces: `KosCatalogView`, `KosFormModal`, `CriteriaManagerModal`

- [ ] **Step 1: Build `KosFormModal.tsx`**

Modal form to add or edit a *kos* alternative: metadata fields (`name`, `area`, `genderType`, `notes`) + dynamically rendered inputs for every leaf criterion grouped cleanly into Main Criteria (`C1`–`C5`) and Walking-Radius Public Facilities (`C6.1`–`C6.4`: Bus Stops, Health Facilities, Masjid Nearby, Restaurants & Warung). Runs `validateAlternativeValues` before dispatch and displays inline errors if any Cost field is `<= 0` or Benefit field is `< 0`.

- [ ] **Step 2: Build `CriteriaManagerModal.tsx`**

Modal allowing the user to view all Level-1 criteria (with Benefit/Cost badges & units), add/rename/delete Level-1 criteria (guarding min 2, max 10), and manage `C6` walking-radius sub-criteria (guarding min 2, max 8).

- [ ] **Step 3: Build `KosCatalogView.tsx` and wire into `src/App.tsx`**

- Top KPI strip: Active Alternatives (`enabled / total`), Criteria Hierarchy (`6 main · 9 leaf`), Current Top Consensus Pick (with score summary).
- Search input + Area filter + Gender filter (`All / Putra / Putri / Campur`) + "Add Kos" and "Manage Criteria" buttons.
- Responsive table displaying each *kos* with enable/disable checkbox, formatted Rent (IDR), Distance (km), Room Size (m²), Facilities & Security scores, compact 4-icon walking-radius pill strip (Bus / Health / Masjid / Warung counts), current AHP/TOPSIS/SAW rank pills, and Edit/Delete actions.

- [ ] **Step 4: Run tests and production build**

Run: `npx vitest run && npm run build`
Expected: All existing tests PASS and `npm run build` exits 0.

- [ ] **Step 5: Commit**

```bash
git add src/components/catalog/ src/App.tsx
git commit -m "feat: add Tab 1 Kos & Criteria Catalog view with full CRUD and walking-radius display"
```

---

### Task 7: Tab 2 — AHP Weighting, Consistency & Ranking View

**Files:**
- Create: `src/components/ahp/PairwiseSliderList.tsx`
- Create: `src/components/ahp/PairwiseMatrixView.tsx`
- Create: `src/components/ahp/ConsistencyCard.tsx`
- Create: `src/components/ahp/HierarchyTreeCard.tsx`
- Create: `src/components/ahp/AhpView.tsx`
- Modify: `src/App.tsx` (mount `AhpView` on `'ahp'` tab)

**Interfaces:**
- Consumes: `useDss()` from `src/store/useDssStore.tsx`; `SAATY_SCALE` from `src/engine/ahp.ts`; `MatrixTable`, `FormulaBanner`, `RankBadge` from `src/components/shared/`
- Produces: `AhpView` and its 4 focused child components

- [ ] **Step 1: Build `PairwiseSliderList.tsx` and `PairwiseMatrixView.tsx`**

- `PairwiseSliderList`: Renders each upper-triangle pair `(A vs B)` on a 17-step discrete Saaty slider (`9 ← 7 ← 5 ← 3 ← 1 → 3 → 5 → 7 → 9`, mirroring IDSS 09 Slides 6–8) with plain-English intensity labels (e.g., *"Monthly Rent is 3× (Moderately) more important than Room Size"*), highlighting a pair if it is flagged as `topInconsistentPair`.
- `PairwiseMatrixView`: Renders the full $n \times n$ matrix with selectable dropdowns on the upper triangle, fixed `1` diagonal, and auto-computed reciprocal fractions on the lower triangle.

- [ ] **Step 2: Build `ConsistencyCard.tsx` and `HierarchyTreeCard.tsx`**

- `ConsistencyCard`: Displays $\lambda_{\max}$, $CI$, $RI$, $CR$ (and $CIH_2$, $RIH_2$, $CRH_2$ for the hierarchy summary), green `Consistent (CR ≤ 0.10)` or amber `Inconsistent (CR > 0.10)` badge, plus when inconsistent, explains the offending pair and offers a 1-click **"Apply Suggested Fix"** button calling `onApplyFix(idA, idB, suggestedValue)`.
- `HierarchyTreeCard`: Visual 3-level hierarchy diagram (Goal 100% → Level-1 criteria with `%` → Level-2 `C6` sub-criteria with local & global `%`) matching IDSS 09 Slide 30.

- [ ] **Step 3: Build `AhpView.tsx` and wire into `src/App.tsx`**

- Preset bar (`Balanced Student`, `Budget Saver`, `Proximity & Comfort`) + View mode toggle (`Saaty Sliders` / `Matrix Grid`).
- Section A: **Level-1 Pairwise Comparison** (6 criteria) + live `ConsistencyCard` + collapsible/visible Column-Normalized Matrix (`Norm_A`) & Priority Vector (`X`).
- Section B: **Level-2 Sub-Criteria Comparison (`C6: Nearby Public Facilities`)** (4 walking-radius sub-criteria) + live `ConsistencyCard` + `Norm_A` & local/global weights.
- Section C: **Hierarchical Consistency (`CRH2`) & Hierarchy Tree** (`CIH2`, `RIH2`, `CRH2` formula breakdown).
- Section D: **Full AHP Alternative Priority Matrix & Final Ranking** (Benefit column-sum & Cost inverse-sum priorities + weighted global AHP score + `RankBadge`).

- [ ] **Step 4: Run tests and production build**

Run: `npx vitest run && npm run build`
Expected: All tests PASS and `npm run build` exits 0.

- [ ] **Step 5: Commit**

```bash
git add src/components/ahp/ src/App.tsx
git commit -m "feat: add Tab 2 Multi-Level AHP weighting, CR/CRH2 diagnostics, and ranking view"
```

---

### Task 8: Tabs 3 & 4 — TOPSIS & SAW Step-by-Step Analysis Views

**Files:**
- Create: `src/components/topsis/TopsisView.tsx`
- Create: `src/components/saw/SawView.tsx`
- Modify: `src/App.tsx` (mount `TopsisView` and `SawView`)

**Interfaces:**
- Consumes: `useDss()` from `src/store/useDssStore.tsx`; `MatrixTable`, `FormulaBanner`, `RankBadge` from `src/components/shared/`; `recharts` (`ResponsiveContainer`, `BarChart`, `Bar`, `XAxis`, `YAxis`, `Tooltip`, `Cell`)
- Produces: `TopsisView`, `SawView`

- [ ] **Step 1: Build `src/components/topsis/TopsisView.tsx`**

- Shows amber warning banner if `!derived.ahp.hierarchy.isHierarchyConsistent` (with button to jump to AHP tab), and empty-state prompt if `!derived.canRank`.
- Displays active global AHP weight pills summing to 100%.
- Step 1: Decision Matrix $X$ (with Euclidean column norms footer row) + Vector-Normalized Matrix $R$ (`FormulaBanner` with IDSS 08 Slide 15).
- Step 2: Weighted Normalized Matrix $Y$ (`y_ij = w_j * r_ij`).
- Step 3: Positive ($A^+$) and Negative ($A^-$) Ideal Solutions table showing Benefit (`max/min`) vs. Cost (`min/max`) labels.
- Step 4 & 5: Ranked summary table ($D_i^+$, $D_i^-$, $V_i = D_i^- / (D_i^- + D_i^+)$, Rank) paired with a Recharts horizontal bar chart of $V_i$.

- [ ] **Step 2: Build `src/components/saw/SawView.tsx`**

- Same inconsistency warning & `< 2` alternatives guard.
- Step 1: Benefit ($x_{ij}/\max$) and Cost ($\min/x_{ij}$) Linear Normalized Matrix $R$ (`FormulaBanner` with IDSS 07/08 Slide 11).
- Step 2: Weighted Contribution Matrix ($w_j r_{ij}$) with final $S_i$ total column, ranked table, and Recharts horizontal bar chart.

- [ ] **Step 3: Wire both views into `src/App.tsx` and verify build**

Run: `npx vitest run && npm run build`
Expected: All tests PASS and `npm run build` exits 0.

- [ ] **Step 4: Commit**

```bash
git add src/components/topsis/ src/components/saw/ src/App.tsx
git commit -m "feat: add Tab 3 TOPSIS 5-step breakdown and Tab 4 SAW analysis views"
```

---

### Task 9: Tab 5 — Comparison, What-If Sensitivity Lab, Print Report & Full Verification

**Files:**
- Create: `src/components/comparison/SensitivityLab.tsx`
- Create: `src/components/comparison/PrintReportView.tsx`
- Create: `src/components/comparison/ComparisonView.tsx`
- Modify: `src/App.tsx`, `src/index.css` (`@media print` rules)

**Interfaces:**
- Consumes: `useDss()` from `src/store/useDssStore.tsx`; `redistributeLevel1Weights`, `runSensitivityScenario` from `src/engine/comparison.ts`; `RankBadge` from `src/components/shared/RankBadge.tsx`; `recharts` (`BarChart`, `RadarChart`, `PolarGrid`, `PolarAngleAxis`, `Radar`, `Legend`, `Tooltip`)
- Produces: `ComparisonView`, `SensitivityLab`, `PrintReportView`

- [ ] **Step 1: Build `src/components/comparison/SensitivityLab.tsx`**

Interactive What-If panel holding local temporary Level-1 weights (initialized from current AHP Level-1 priority vector, synced via a "Reset to AHP Weights" button). Renders 6 sliders (`0%`–`100%`) wired to `redistributeLevel1Weights` + `runSensitivityScenario`, displaying live #1 pick cards for AHP/TOPSIS/SAW with a highlighted **"Rank Reversal Detected"** badge whenever any top pick differs from the AHP baseline, plus a compact baseline-vs-simulated rank delta table.

- [ ] **Step 2: Build `src/components/comparison/PrintReportView.tsx` and `@media print` CSS**

Clean print-only summary (`hidden print:block`) containing: UGM Kos IDSS Report title & timestamp, active AHP Level-1 & Level-2 weights + `CR1/CR2/CRH2`, side-by-side AHP/TOPSIS/SAW ranking table, and Spearman $\rho$ agreement summary. Add `@media print` rules in `src/index.css` hiding sidebar/toolbar chrome when printing.

- [ ] **Step 3: Build `src/components/comparison/ComparisonView.tsx` and wire into `src/App.tsx`**

- **Consensus Hero Banner:** Shows Full / Majority / Divergent agreement status, #1 *kos* per method, and Spearman $\rho$ pairwise badges (`AHP–TOPSIS`, `AHP–SAW`, `TOPSIS–SAW`) + **"Print / Save PDF Report"** button (`window.print()`).
- **Side-by-Side Ranking Table:** All enabled *kos* with AHP, TOPSIS, SAW scores & ranks + Rank Spread column.
- **Visual Comparison Charts:**
  - Grouped Bar Chart comparing normalized scores (0–100% scale relative to each method's max or raw 0–1 score with clear axis tooltip) across AHP, TOPSIS, and SAW.
  - Radar Chart comparing the Top 3 *kos* across the 6 Level-1 criteria dimensions (using SAW-normalized 0–100% scores, averaging `C6.1..C6.4` for `C6`).
- **What-If Sensitivity Lab** embedded below the charts.

- [ ] **Step 4: Run full automated test suite and production build**

Run: `npx vitest run && npm run build`
Expected: Every test file (`dataset`, `ahp`, `topsis`, `saw`, `comparison`, `useDssStore`) PASSES with 0 failures, and `npm run build` succeeds with 0 errors.

- [ ] **Step 5: Run interactive browser smoke verification**

Start dev server (`npm run dev -- --port 5173`), verify HTTP 200 and clean console/runtime rendering across all 5 tabs:
1. Catalog: default 8 UGM *kos* visible with walking-radius counts; adding/toggling a *kos* updates rankings.
2. AHP: presets switch cleanly with `CRH2 < 0.10`; triggering an inconsistent pair shows the warning + "Apply Suggested Fix" restores consistency.
3. TOPSIS & SAW: all intermediate matrices render cleanly without `NaN` or horizontal overflow.
4. Comparison: grouped bar + radar charts render; dragging Rent slider to 85% in What-If Lab shifts the #1 recommendation; JSON export/import round-trips cleanly.

- [ ] **Step 6: Commit**

```bash
git add src/components/comparison/ src/App.tsx src/index.css
git commit -m "feat: add Tab 5 method comparison, What-If sensitivity lab, and print report"
```
