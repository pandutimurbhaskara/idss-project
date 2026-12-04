import { useState } from 'react';
import { Grid3X3, Sliders } from 'lucide-react';
import { useDss } from '../../store/useDssStore';
import { AHP_PRESETS } from '../../data/ahpPresets';
import { FormulaBanner } from '../shared/FormulaBanner';
import { MatrixTable } from '../shared/MatrixTable';
import { RankBadge } from '../shared/RankBadge';
import {
  explainAhpAltPriorityCell,
  explainAhpConsistencyRatioCell,
  explainAhpFinalScoreCell,
  explainAhpGlobalSubWeight,
  explainAhpNormCell,
  explainAhpPriorityCell,
  explainAhpWeightedSumCell,
} from '../../engine/explanations';
import { PairwiseSliderList } from './PairwiseSliderList';
import { PairwiseMatrixView } from './PairwiseMatrixView';
import { ConsistencyCard } from './ConsistencyCard';
import { HierarchyTreeCard } from './HierarchyTreeCard';

export function AhpView() {
  const { state, dispatch, derived } = useDss();
  const [inputMode, setInputMode] = useState<'sliders' | 'matrix'>('sliders');
  const [showL1Norm, setShowL1Norm] = useState(true);
  const [showL2Norm, setShowL2Norm] = useState(false);

  const { hierarchy, ranking } = derived.ahp;
  const l1Items = state.criteria.map((c) => ({ id: c.id, code: c.code, name: c.name }));
  const l1FullLabels = l1Items.map((i) => `${i.code} ${i.name}`);
  const l1LabelById = Object.fromEntries(l1Items.map((i) => [i.id, `${i.code} ${i.name}`]));

  const parentCriteria = state.criteria.filter((c) => c.subCriteria && c.subCriteria.length > 0);
  const altById = Object.fromEntries(derived.enabledAlternatives.map((a) => [a.id, a]));

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#0F2A4A]">
              Analytic Hierarchy Process (AHP) — Multi-Level Weighting &amp; Ranking
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Compare criteria pairwise on Saaty&apos;s 1–9 scale to derive verified global weights
              used across AHP, TOPSIS, and SAW.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setInputMode('sliders')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                inputMode === 'sliders'
                  ? 'bg-white text-[#0F2A4A] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sliders className="h-3.5 w-3.5" />
              Saaty Sliders
            </button>
            <button
              type="button"
              onClick={() => setInputMode('matrix')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                inputMode === 'matrix'
                  ? 'bg-white text-[#0F2A4A] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              Matrix Grid
            </button>
          </div>
        </div>

        {/* Preset Quick Selector */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {AHP_PRESETS.map((p) => {
            const active = state.activePresetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => dispatch({ type: 'SET_PRESET', presetId: p.id })}
                className={`rounded-xl border p-3 text-left transition ${
                  active
                    ? 'border-[#0F2A4A] bg-[#0F2A4A]/5 ring-1 ring-[#0F2A4A]'
                    : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                }`}
              >
                <div className="text-xs font-bold text-[#0F2A4A]">{p.name}</div>
                <p className="mt-0.5 text-[11px] text-slate-500">{p.description}</p>
              </button>
            );
          })}
        </div>

        <FormulaBanner
          title="AHP Core Equations"
          slideRef="IDSS 09 · Slides 14–29"
          formulaLatex={`\\text{Norm\\_A}(i,j) = \\frac{A(i,j)}{\\sum_{k=1}^{n} A(k,j)} \\qquad X_i = \\frac{1}{n}\\sum_{j=1}^{n} \\text{Norm\\_A}(i,j) \\qquad CI = \\frac{\\lambda_{\\max} - n}{n - 1} \\qquad CR = \\frac{CI}{RI} \\le 0.10`}
        />
      </div>

      {/* Level 1 Section */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#0F2A4A]">
              Level 1: Main Criteria Pairwise Comparison ({l1Items.length} Criteria ·{' '}
              {(l1Items.length * (l1Items.length - 1)) / 2} Pairs)
            </h3>
            <p className="text-xs text-slate-500">
              Slide left to favor the left criterion, or right to favor the right criterion.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowL1Norm((v) => !v)}
            className="text-xs font-semibold text-[#0F2A4A] hover:underline"
          >
            {showL1Norm ? 'Hide' : 'Show'} Normalized Matrix (Norm_A)
          </button>
        </div>

        {inputMode === 'sliders' ? (
          <PairwiseSliderList
            items={l1Items}
            pairs={state.level1Pairs}
            topInconsistentPair={hierarchy.level1.topInconsistentPair}
            isConsistent={hierarchy.level1.isConsistent}
            onChangePair={(idA, idB, value) =>
              dispatch({ type: 'SET_LEVEL1_PAIR', idA, idB, value })
            }
          />
        ) : (
          <PairwiseMatrixView
            items={l1Items}
            matrix={hierarchy.level1.pairwiseMatrix}
            columnSums={hierarchy.level1.columnSums}
            topInconsistentPair={hierarchy.level1.topInconsistentPair}
            isConsistent={hierarchy.level1.isConsistent}
            onChangePair={(idA, idB, value) =>
              dispatch({ type: 'SET_LEVEL1_PAIR', idA, idB, value })
            }
          />
        )}

        <ConsistencyCard
          title="Level-1 Consistency Check"
          result={hierarchy.level1}
          labelById={l1LabelById}
          onApplyFix={(idA, idB, suggestedValue) =>
            dispatch({ type: 'SET_LEVEL1_PAIR', idA, idB, value: suggestedValue })
          }
        />

        {showL1Norm && (
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-600">
              Level-1 Normalized Matrix (Norm_A) &amp; Priority Vector (X)
            </h4>
            <MatrixTable
              rowHeaderTitle="Criterion"
              rowHeaders={l1FullLabels}
              colHeaders={l1Items.map((i) => i.code)}
              values={hierarchy.level1.normalizedMatrix}
              extraColumns={[
                {
                  header: 'Priority (X)',
                  values: hierarchy.level1.priorityVector,
                  emphasize: true,
                },
                {
                  header: 'Ax',
                  values: hierarchy.level1.weightedSumVector,
                },
                {
                  header: 'Ax / X',
                  values: hierarchy.level1.consistencyVector,
                },
              ]}
              explainCell={(r, c) => explainAhpNormCell(hierarchy.level1, r, c, l1FullLabels)}
              explainExtraCell={(r, extraIdx) => {
                if (extraIdx === 0) return explainAhpPriorityCell(hierarchy.level1, r, l1FullLabels);
                if (extraIdx === 1) return explainAhpWeightedSumCell(hierarchy.level1, r, l1FullLabels);
                if (extraIdx === 2) return explainAhpConsistencyRatioCell(hierarchy.level1, r, l1FullLabels);
                return null;
              }}
            />
          </div>
        )}
      </section>

      {/* Level 2 Sub-Criteria Sections */}
      {parentCriteria.map((parent) => {
        const subItems = (parent.subCriteria ?? []).map((s) => ({
          id: s.id,
          code: s.code,
          name: s.name,
        }));
        const subResult = hierarchy.subResults[parent.id];
        if (!subResult) return null;
        const subLabelById = Object.fromEntries(subItems.map((i) => [i.id, `${i.code} ${i.name}`]));

        return (
          <section
            key={parent.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#0F2A4A]">
                  Level 2: {parent.code} {parent.name} Sub-Criteria ({subItems.length} Walking-Radius
                  Factors · {(subItems.length * (subItems.length - 1)) / 2} Pairs)
                </h3>
                <p className="text-xs text-slate-500">
                  Determines local weights among Bus Stops, Health Facilities, Masjid, and Warung
                  within ~500m.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowL2Norm((v) => !v)}
                className="text-xs font-semibold text-[#0F2A4A] hover:underline"
              >
                {showL2Norm ? 'Hide' : 'Show'} Sub-Criteria Norm_A
              </button>
            </div>

            {inputMode === 'sliders' ? (
              <PairwiseSliderList
                items={subItems}
                pairs={state.subPairs[parent.id] ?? {}}
                topInconsistentPair={subResult.topInconsistentPair}
                isConsistent={subResult.isConsistent}
                onChangePair={(idA, idB, value) =>
                  dispatch({ type: 'SET_SUB_PAIR', parentId: parent.id, idA, idB, value })
                }
              />
            ) : (
              <PairwiseMatrixView
                items={subItems}
                matrix={subResult.pairwiseMatrix}
                columnSums={subResult.columnSums}
                topInconsistentPair={subResult.topInconsistentPair}
                isConsistent={subResult.isConsistent}
                onChangePair={(idA, idB, value) =>
                  dispatch({ type: 'SET_SUB_PAIR', parentId: parent.id, idA, idB, value })
                }
              />
            )}

            <ConsistencyCard
              title={`Level-2 Consistency (${parent.code} ${parent.name})`}
              result={subResult}
              labelById={subLabelById}
              onApplyFix={(idA, idB, suggestedValue) =>
                dispatch({
                  type: 'SET_SUB_PAIR',
                  parentId: parent.id,
                  idA,
                  idB,
                  value: suggestedValue,
                })
              }
            />

            {showL2Norm && (
              <MatrixTable
                rowHeaderTitle="Sub-Criterion"
                rowHeaders={subItems.map((i) => `${i.code} ${i.name}`)}
                colHeaders={subItems.map((i) => i.code)}
                values={subResult.normalizedMatrix}
                extraColumns={[
                  { header: 'Local Weight', values: subResult.priorityVector, emphasize: true },
                  {
                    header: 'Global Weight',
                    values: subItems.map((s) => hierarchy.globalLeafWeights[s.id] ?? 0),
                    emphasize: true,
                  },
                ]}
                explainCell={(r, c) =>
                  explainAhpNormCell(
                    subResult,
                    r,
                    c,
                    subItems.map((i) => `${i.code} ${i.name}`)
                  )
                }
                explainExtraCell={(r, extraIdx) => {
                  const subLabels = subItems.map((i) => `${i.code} ${i.name}`);
                  if (extraIdx === 0) return explainAhpPriorityCell(subResult, r, subLabels);
                  if (extraIdx === 1) {
                    const parentIdx = state.criteria.findIndex((c) => c.id === parent.id);
                    const parentW = hierarchy.level1.priorityVector[parentIdx] ?? 0;
                    const localW = subResult.priorityVector[r] ?? 0;
                    const globalW = hierarchy.globalLeafWeights[subItems[r].id] ?? 0;
                    return explainAhpGlobalSubWeight(
                      `${parent.code} ${parent.name}`,
                      subLabels[r],
                      parentW,
                      localW,
                      globalW
                    );
                  }
                  return null;
                }}
              />
            )}
          </section>
        );
      })}

      {/* Hierarchy Tree & CRH2 */}
      <HierarchyTreeCard criteria={state.criteria} hierarchy={hierarchy} />

      {/* Full AHP Alternative Ranking */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div>
          <h3 className="text-sm font-bold text-[#0F2A4A]">
            Full AHP Alternative Priority Synthesis &amp; Final Ranking
          </h3>
          <p className="text-xs text-slate-500">
            Benefit leaves use column-sum normalization (x / Σx); Cost leaves (Rent, Distance) use
            inverse normalization ((1/x) / Σ(1/x)) so lower cost receives higher priority.
          </p>
        </div>

        {!derived.canRank ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-600">
            Enable at least 2 kos alternatives in Tab 1 to compute AHP rankings.
          </div>
        ) : (
          <>
            <MatrixTable
              rowHeaderTitle="Kos Alternative"
              rowHeaders={derived.enabledAlternatives.map((a) => `${a.code} · ${a.name}`)}
              colHeaders={derived.leafCriteria.map((l) => l.code)}
              colSubHeaders={derived.leafCriteria.map(
                (l) => `w=${((hierarchy.globalLeafWeights[l.id] ?? 0) * 100).toFixed(1)}%`
              )}
              values={ranking.priorityMatrix}
              extraColumns={[
                {
                  header: 'AHP Score',
                  values: derived.enabledAlternatives.map(
                    (a) => ranking.scores.find((s) => s.alternativeId === a.id)?.score ?? 0
                  ),
                  emphasize: true,
                },
              ]}
              explainCell={(r, c) =>
                explainAhpAltPriorityCell(
                  derived.enabledAlternatives,
                  derived.leafCriteria,
                  ranking.priorityMatrix,
                  r,
                  c
                )
              }
              explainExtraCell={(r, extraIdx) => {
                if (extraIdx !== 0) return null;
                const alt = derived.enabledAlternatives[r];
                const score = ranking.scores.find((s) => s.alternativeId === alt.id)?.score ?? 0;
                return explainAhpFinalScoreCell(
                  alt,
                  derived.leafCriteria,
                  ranking.priorityMatrix[r] ?? [],
                  hierarchy.globalLeafWeights,
                  score
                );
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {ranking.scores.map((s) => {
                const alt = altById[s.alternativeId];
                if (!alt) return null;
                return (
                  <div
                    key={s.alternativeId}
                    className={`rounded-xl border p-3.5 ${
                      s.rank === 1
                        ? 'border-amber-300 bg-amber-50/70'
                        : 'border-slate-200 bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <RankBadge rank={s.rank} />
                      <span className="font-mono text-sm font-bold text-[#0F2A4A] tabular-nums">
                        {s.score.toFixed(4)}
                      </span>
                    </div>
                    <div className="mt-2 text-xs font-bold text-slate-900 truncate">
                      {alt.code} · {alt.name}
                    </div>
                    <div className="text-[11px] text-slate-500">{alt.area}</div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
