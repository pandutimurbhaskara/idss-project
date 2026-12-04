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
  explainSawExtremeCell,
  explainSawFinalScoreCell,
  explainSawNormalizedCell,
  explainSawWeightedCell,
} from '../../engine/explanations';

export function SawView({ onJumpToAhp }: { onJumpToAhp: () => void }) {
  const { derived } = useDss();
  const [pickedAltId, setPickedAltId] = useState<string | null>(null);
  const { hierarchy } = derived.ahp;
  const saw = derived.saw;

  if (!derived.canRank || !saw) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <h2 className="text-base font-bold text-[#0F2A4A]">SAW Analysis Unavailable</h2>
        <p className="mt-1 text-xs text-slate-600">
          Enable at least 2 UGM kos alternatives in Tab 1 (Kos &amp; Criteria) to compute SAW
          rankings.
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

  const scoreById = Object.fromEntries(saw.scores.map((s) => [s.alternativeId, s.score]));

  const chartData = saw.scores.map((s) => {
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
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#0F2A4A]">
            SAW — Simple Additive Weighting Analysis
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Normalizes each attribute linearly relative to the best alternative (max for Benefit,
            min for Cost), then aggregates weighted preference scores Sᵢ = Σ wⱼ·rᵢⱼ using AHP global
            weights.
          </p>
        </div>

        {!hierarchy.isHierarchyConsistent && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              <span>{formatConsistencyWarning(hierarchy)}</span>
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

        <FormulaBanner
          title="SAW Linear Normalization & Weighted Sum"
          slideRef="IDSS 07 & 08 · Slides 11–12"
          formulaLatex={`r_{ij} = \\begin{cases} \\dfrac{x_{ij}}{\\max_k x_{kj}} & \\text{(Benefit)} \\\\[8pt] \\dfrac{\\min_k x_{kj}}{x_{ij}} & \\text{(Cost)} \\end{cases} \\qquad S_i = \\sum_{j=1}^{L} w_j \\cdot r_{ij}`}
        />
      </div>

      {/* Step 1: Normalized Matrix R */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <h3 className="text-sm font-bold text-[#0F2A4A]">
          Step 1: Linear Normalized Matrix (R)
        </h3>
        <MatrixTable
          rowHeaders={altLabels}
          colHeaders={colHeaders}
          colSubHeaders={colSubHeaders}
          values={saw.normalizedMatrix}
          footerRows={[
            {
              label: 'Ref Extreme (max / min)',
              values: saw.columnExtremes.map((v, j) => {
                const leaf = derived.leafCriteria[j];
                const tag = leaf?.type === 'cost' ? 'min ' : 'max ';
                if (leaf?.id === 'monthlyRent') return `${tag}${Math.round(v).toLocaleString('id-ID')}`;
                return `${tag}${Number.isInteger(v) ? v : v.toFixed(2)}`;
              }),
              highlight: true,
            },
          ]}
          explainCell={(r, c) =>
            explainSawNormalizedCell(derived.enabledAlternatives, derived.leafCriteria, saw, r, c)
          }
          explainFooterCell={(_, c) => explainSawExtremeCell(derived.leafCriteria, saw, c)}
        />
      </section>

      {/* Step 2: Weighted Contribution Matrix */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <h3 className="text-sm font-bold text-[#0F2A4A]">
          Step 2: Weighted Score Contributions (wⱼ · rᵢⱼ) &amp; Total Sᵢ
        </h3>
        <MatrixTable
          rowHeaders={altLabels}
          colHeaders={colHeaders}
          colSubHeaders={colSubHeaders}
          values={saw.weightedMatrix}
          extraColumns={[
            {
              header: 'Total Sᵢ',
              values: derived.enabledAlternatives.map((a) => scoreById[a.id] ?? 0),
              emphasize: true,
            },
          ]}
          explainCell={(r, c) =>
            explainSawWeightedCell(
              derived.enabledAlternatives,
              derived.leafCriteria,
              saw,
              hierarchy.globalLeafWeights,
              r,
              c
            )
          }
          explainExtraCell={(r, extraIdx) => {
            if (extraIdx !== 0) return null;
            const alt = derived.enabledAlternatives[r];
            return explainSawFinalScoreCell(
              alt,
              derived.leafCriteria,
              saw,
              r,
              scoreById[alt.id] ?? 0
            );
          }}
        />
      </section>

      {/* Step 3: Final Ranking & Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-[#0F2A4A]">Final SAW Ranking</h3>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6">
            <div className="no-print mb-1.5 flex items-center justify-end gap-1.5 text-[11px] text-slate-500">
              <MousePointerClick className="h-3.5 w-3.5 text-[#C99700]" />
              <span>Click any Sᵢ score to inspect its summation</span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0F2A4A] text-white">
                    <th className="px-3 py-2.5 text-center">Rank</th>
                    <th className="px-3 py-2.5 text-left">Kos Alternative</th>
                    <th className="px-3 py-2.5 text-right font-mono text-amber-200">
                      SAW Score (Sᵢ)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {saw.scores.map((s) => {
                    const alt = altById[s.alternativeId];
                    const active = pickedAltId === s.alternativeId;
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
                          onClick={() =>
                            setPickedAltId((prev) =>
                              prev === s.alternativeId ? null : s.alternativeId
                            )
                          }
                          title="Click to inspect Sᵢ summation"
                          className={`px-3 py-2.5 text-right font-mono font-bold tabular-nums cursor-pointer transition underline decoration-dotted underline-offset-4 ${
                            active
                              ? 'bg-[#0F2A4A] text-amber-200 ring-2 ring-inset ring-[#C99700]'
                              : 'text-[#0F2A4A] hover:bg-amber-100/80 decoration-slate-400'
                          }`}
                        >
                          {s.score.toFixed(4)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {pickedAltId && altById[pickedAltId] && (
              <CalculationInspector
                explanation={explainSawFinalScoreCell(
                  altById[pickedAltId],
                  derived.leafCriteria,
                  saw,
                  altIdxById[pickedAltId],
                  scoreById[pickedAltId] ?? 0
                )}
                onClose={() => setPickedAltId(null)}
              />
            )}
          </div>

          <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="text-xs font-bold text-[#0F2A4A] mb-3">
              Weighted Preference Score (Sᵢ) Comparison
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" domain={[0, 1]} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="code" width={36} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(val: number) => [val.toFixed(4), 'SAW Sᵢ']}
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
