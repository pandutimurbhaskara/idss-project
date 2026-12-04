import { useState } from 'react';
import { AlertTriangle, MousePointerClick } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatConsistencyWarning, useDss } from '../../store/useDssStore';
import { FormulaBanner } from '../shared/FormulaBanner';
import { MatrixTable } from '../shared/MatrixTable';
import { RankBadge } from '../shared/RankBadge';
import { CalculationInspector } from '../shared/CalculationInspector';
import {
  explainTopsisColumnNorm,
  explainTopsisDistanceCell,
  explainTopsisIdealCell,
  explainTopsisNormalizedCell,
  explainTopsisPreferenceCell,
  explainTopsisWeightedCell,
} from '../../engine/explanations';

type TopsisMetricPick = { altId: string; metric: 'dPos' | 'dNeg' | 'vi' };

export function TopsisView({ onJumpToAhp }: { onJumpToAhp: () => void }) {
  const { derived } = useDss();
  const [pickedMetric, setPickedMetric] = useState<TopsisMetricPick | null>(null);
  const { hierarchy } = derived.ahp;
  const topsis = derived.topsis;

  if (!derived.canRank || !topsis) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <h2 className="text-base font-bold text-[#0F2A4A]">TOPSIS Analysis Unavailable</h2>
        <p className="mt-1 text-xs text-slate-600">
          Enable at least 2 UGM kos alternatives in Tab 1 (Kos &amp; Criteria) to compute TOPSIS
          matrices.
        </p>
      </div>
    );
  }

  const altLabels = derived.enabledAlternatives.map((a) => `${a.code} · ${a.name}`);
  const altById = Object.fromEntries(derived.enabledAlternatives.map((a) => [a.id, a]));
  const altIdxById = Object.fromEntries(derived.enabledAlternatives.map((a, idx) => [a.id, idx]));

  const colHeaders = derived.leafCriteria.map((l) => l.code);
  const colSubHeaders = derived.leafCriteria.map(
    (l) => `${l.type === 'cost' ? 'Cost' : 'Benefit'} · ${((hierarchy.globalLeafWeights[l.id] ?? 0) * 100).toFixed(1)}%`
  );

  const chartData = topsis.scores.map((s) => {
    const alt = altById[s.alternativeId];
    return {
      code: alt?.code ?? s.alternativeId,
      name: alt ? `${alt.code} ${alt.name}` : s.alternativeId,
      score: Number(s.score.toFixed(4)),
      rank: s.rank,
    };
  });

  return (
    <div className="space-y-6">
      {/* Header + Weight Pills */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#0F2A4A]">
            TOPSIS — Technique for Order Preference by Similarity to Ideal Solution
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Ranks UGM kos alternatives by shortest Euclidean distance to Positive Ideal Solution
            (A⁺) and farthest distance from Negative Ideal Solution (A⁻) using verified AHP global
            weights.
          </p>
        </div>

        {!hierarchy.isHierarchyConsistent && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              <span>
                {formatConsistencyWarning(hierarchy)} Results update live, but consider fixing AHP
                consistency before presenting.
              </span>
            </div>
            <button
              type="button"
              onClick={onJumpToAhp}
              className="rounded-lg bg-amber-900 px-3 py-1 font-semibold text-white hover:bg-amber-800"
            >
              Fix in AHP Tab
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          {derived.leafCriteria.map((l) => (
            <span
              key={l.id}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-700"
            >
              <strong className="font-mono text-[#0F2A4A]">{l.code}</strong> {l.name}:{' '}
              <strong className="font-mono">
                {((hierarchy.globalLeafWeights[l.id] ?? 0) * 100).toFixed(1)}%
              </strong>
            </span>
          ))}
        </div>
      </div>

      {/* Step 1: Decision Matrix X + Vector Normalization R */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-[#0F2A4A]">
          Step 1: Decision Matrix (X) &amp; Euclidean Vector Normalization (R)
        </h3>
        <FormulaBanner
          title="Vector Normalization"
          slideRef="IDSS 08 · Slide 15"
          formulaLatex={`r_{ij} = \\frac{x_{ij}}{\\sqrt{\\sum_{i=1}^{m} x_{ij}^2}}`}
          description="Identical Euclidean vector normalization applied to both Benefit and Cost criteria."
        />

        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-600">
            Raw Decision Matrix (X) with Euclidean Column Norms
          </div>
          <MatrixTable
            rowHeaders={altLabels}
            colHeaders={colHeaders}
            colSubHeaders={derived.leafCriteria.map((l) => l.type)}
            values={topsis.decisionMatrix}
            formatCell={(val, _, j) => {
              const id = derived.leafCriteria[j]?.id;
              if (id === 'monthlyRent') return Math.round(val).toLocaleString('id-ID');
              return Number.isInteger(val) ? String(val) : val.toFixed(2);
            }}
            footerRows={[
              {
                label: 'Norm √(Σx²)',
                values: topsis.columnNorms.map((v, j) =>
                  derived.leafCriteria[j]?.id === 'monthlyRent'
                    ? v.toLocaleString('id-ID', { maximumFractionDigits: 1 })
                    : v.toFixed(4)
                ),
                highlight: true,
              },
            ]}
            explainFooterCell={(_, c) =>
              explainTopsisColumnNorm(derived.enabledAlternatives, derived.leafCriteria, topsis, c)
            }
          />
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-600">Normalized Matrix (R)</div>
          <MatrixTable
            rowHeaders={altLabels}
            colHeaders={colHeaders}
            colSubHeaders={colSubHeaders}
            values={topsis.normalizedMatrix}
            explainCell={(r, c) =>
              explainTopsisNormalizedCell(
                derived.enabledAlternatives,
                derived.leafCriteria,
                topsis,
                r,
                c
              )
            }
          />
        </div>
      </section>

      {/* Step 2 & 3: Weighted Matrix Y + Ideal Solutions A+ / A- */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-[#0F2A4A]">
          Steps 2 &amp; 3: Weighted Normalized Matrix (Y) &amp; Ideal Solutions (A⁺, A⁻)
        </h3>
        <FormulaBanner
          title="Weighted Matrix & Ideal Vectors"
          slideRef="IDSS 08 · Slides 16–18"
          formulaLatex={`y_{ij} = w_j \\cdot r_{ij} \\qquad y_j^+ = \\begin{cases} \\max_i y_{ij} & \\text{(Benefit)} \\\\ \\min_i y_{ij} & \\text{(Cost)} \\end{cases} \\qquad y_j^- = \\begin{cases} \\min_i y_{ij} & \\text{(Benefit)} \\\\ \\max_i y_{ij} & \\text{(Cost)} \\end{cases}`}
        />
        <MatrixTable
          rowHeaders={altLabels}
          colHeaders={colHeaders}
          colSubHeaders={colSubHeaders}
          values={topsis.weightedMatrix}
          footerRows={[
            { label: 'A⁺ (Positive Ideal)', values: topsis.idealPositive, highlight: true },
            { label: 'A⁻ (Negative Ideal)', values: topsis.idealNegative },
          ]}
          explainCell={(r, c) =>
            explainTopsisWeightedCell(
              derived.enabledAlternatives,
              derived.leafCriteria,
              topsis,
              hierarchy.globalLeafWeights,
              r,
              c
            )
          }
          explainFooterCell={(fIdx, c) =>
            explainTopsisIdealCell(
              derived.leafCriteria,
              topsis,
              fIdx === 0 ? 'positive' : 'negative',
              c
            )
          }
        />
      </section>

      {/* Step 4 & 5: Distances, Vi, Ranking & Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-[#0F2A4A]">
          Steps 4 &amp; 5: Ideal Distances (D⁺, D⁻), Relative Closeness (Vᵢ) &amp; Ranking
        </h3>
        <FormulaBanner
          title="Euclidean Distances & Preference Score"
          slideRef="IDSS 08 · Slides 19–20"
          formulaLatex={`D_i^+ = \\sqrt{\\sum_{j=1}^{L} (y_j^+ - y_{ij})^2} \\qquad D_i^- = \\sqrt{\\sum_{j=1}^{L} (y_{ij} - y_j^-)^2} \\qquad V_i = \\frac{D_i^-}{D_i^- + D_i^+} \\in [0, 1]`}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7">
            <div className="no-print mb-1.5 flex items-center justify-end gap-1.5 text-[11px] text-slate-500">
              <MousePointerClick className="h-3.5 w-3.5 text-[#C99700]" />
              <span>Click any Dᵢ⁺, Dᵢ⁻, or Vᵢ cell to inspect its calculation</span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0F2A4A] text-white">
                    <th className="px-3 py-2.5 text-center">Rank</th>
                    <th className="px-3 py-2.5 text-left">Kos Alternative</th>
                    <th className="px-3 py-2.5 text-right font-mono">Dᵢ⁺</th>
                    <th className="px-3 py-2.5 text-right font-mono">Dᵢ⁻</th>
                    <th className="px-3 py-2.5 text-right font-mono text-amber-200">Vᵢ Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {topsis.scores.map((s) => {
                    const alt = altById[s.alternativeId];
                    const origIdx = altIdxById[s.alternativeId] ?? 0;
                    const togglePick = (metric: 'dPos' | 'dNeg' | 'vi') =>
                      setPickedMetric((prev) =>
                        prev && prev.altId === s.alternativeId && prev.metric === metric
                          ? null
                          : { altId: s.alternativeId, metric }
                      );
                    const cellClass = (metric: 'dPos' | 'dNeg' | 'vi', bold = false) => {
                      const active =
                        pickedMetric?.altId === s.alternativeId && pickedMetric.metric === metric;
                      return `px-3 py-2.5 text-right font-mono tabular-nums cursor-pointer transition underline decoration-dotted underline-offset-4 ${
                        active
                          ? 'bg-[#0F2A4A] text-amber-200 font-bold ring-2 ring-inset ring-[#C99700]'
                          : bold
                            ? 'font-bold text-[#0F2A4A] hover:bg-amber-100/80 decoration-slate-400'
                            : 'text-slate-700 hover:bg-sky-50 hover:text-[#0F2A4A] decoration-slate-300'
                      }`;
                    };

                    return (
                      <tr
                        key={s.alternativeId}
                        className={s.rank === 1 ? 'bg-amber-50/70 font-semibold' : 'hover:bg-slate-50'}
                      >
                        <td className="px-3 py-2.5 text-center">
                          <RankBadge rank={s.rank} />
                        </td>
                        <td className="px-3 py-2.5 text-slate-900">
                          <span className="font-mono font-bold text-[#0F2A4A] mr-1.5">
                            {alt?.code}
                          </span>
                          {alt?.name}
                          <span className="ml-1.5 text-[11px] font-normal text-slate-500">
                            ({alt?.area})
                          </span>
                        </td>
                        <td
                          onClick={() => togglePick('dPos')}
                          title="Click to inspect Dᵢ⁺ calculation"
                          className={cellClass('dPos')}
                        >
                          {topsis.distancePositive[origIdx].toFixed(4)}
                        </td>
                        <td
                          onClick={() => togglePick('dNeg')}
                          title="Click to inspect Dᵢ⁻ calculation"
                          className={cellClass('dNeg')}
                        >
                          {topsis.distanceNegative[origIdx].toFixed(4)}
                        </td>
                        <td
                          onClick={() => togglePick('vi')}
                          title="Click to inspect Vᵢ calculation"
                          className={cellClass('vi', true)}
                        >
                          {s.score.toFixed(4)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {pickedMetric && altById[pickedMetric.altId] && (
              <CalculationInspector
                explanation={
                  pickedMetric.metric === 'dPos'
                    ? explainTopsisDistanceCell(
                        altById[pickedMetric.altId],
                        derived.leafCriteria,
                        topsis,
                        altIdxById[pickedMetric.altId],
                        'positive'
                      )
                    : pickedMetric.metric === 'dNeg'
                      ? explainTopsisDistanceCell(
                          altById[pickedMetric.altId],
                          derived.leafCriteria,
                          topsis,
                          altIdxById[pickedMetric.altId],
                          'negative'
                        )
                      : explainTopsisPreferenceCell(
                          altById[pickedMetric.altId],
                          topsis.distancePositive[altIdxById[pickedMetric.altId]],
                          topsis.distanceNegative[altIdxById[pickedMetric.altId]],
                          topsis.scores.find((x) => x.alternativeId === pickedMetric.altId)?.score ??
                            0
                        )
                }
                onClose={() => setPickedMetric(null)}
              />
            )}
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="text-xs font-bold text-[#0F2A4A] mb-3">
              Preference Score (Vᵢ) Distribution
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" domain={[0, 1]} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="code" width={36} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(val: number) => [val.toFixed(4), 'TOPSIS Vᵢ']}
                    labelFormatter={(label) =>
                      chartData.find((d) => d.code === label)?.name ?? String(label)
                    }
                  />
                  <Bar dataKey="score" radius={[0, 6, 6, 0]}>
                    {chartData.map((entry) => (
                      <Cell
                        key={entry.code}
                        fill={entry.rank === 1 ? '#C99700' : '#0F2A4A'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
