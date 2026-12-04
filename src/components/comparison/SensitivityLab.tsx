import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, FlaskConical, Minus, RotateCcw, Sparkles } from 'lucide-react';
import { useDss } from '../../store/useDssStore';
import { redistributeLevel1Weights, runSensitivityScenario } from '../../engine/comparison';
import { RankBadge } from '../shared/RankBadge';

export function SensitivityLab() {
  const { state, derived } = useDss();
  const baselineComparison = derived.comparison;
  const hierarchy = derived.ahp.hierarchy;

  const baselineL1 = useMemo(
    () =>
      Object.fromEntries(
        state.criteria.map((c, idx) => [c.id, hierarchy.level1.priorityVector[idx] ?? 0])
      ),
    [state.criteria, hierarchy.level1.priorityVector]
  );

  const baselineSignature = useMemo(
    () =>
      state.criteria
        .map((c) => `${c.id}:${(baselineL1[c.id] ?? 0).toFixed(5)}`)
        .join('|'),
    [state.criteria, baselineL1]
  );

  const [simWeights, setSimWeights] = useState<Record<string, number>>(baselineL1);

  useEffect(() => {
    setSimWeights(baselineL1);
  }, [baselineSignature, baselineL1]);

  const scenario = useMemo(() => {
    if (!baselineComparison || !derived.canRank) return null;
    return runSensitivityScenario(
      derived.enabledAlternatives,
      state.criteria,
      hierarchy,
      simWeights,
      baselineComparison
    );
  }, [baselineComparison, derived.canRank, derived.enabledAlternatives, state.criteria, hierarchy, simWeights]);

  if (!baselineComparison || !scenario) return null;

  const altById = Object.fromEntries(derived.enabledAlternatives.map((a) => [a.id, a]));
  const baseRowById = Object.fromEntries(baselineComparison.rows.map((r) => [r.alternativeId, r]));

  const isModified = state.criteria.some(
    (c) => Math.abs((simWeights[c.id] ?? 0) - (baselineL1[c.id] ?? 0)) > 0.005
  );

  return (
    <section className="no-print rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-[#0F2A4A]" />
            <h3 className="text-sm font-bold text-[#0F2A4A]">
              What-If Weight Sensitivity Lab (Live Simulation)
            </h3>
            {scenario.anyTopPickChanged && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[11px] font-bold text-amber-950">
                <Sparkles className="h-3 w-3" /> Rank Reversal Detected
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            Temporarily drag any Level-1 criterion weight (auto re-normalized to 100%) to test
            decision robustness without altering your saved AHP pairwise judgments.
          </p>
        </div>

        <button
          type="button"
          disabled={!isModified}
          onClick={() => setSimWeights(baselineL1)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to AHP Weights
        </button>
      </div>

      {/* Sliders */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {state.criteria.map((c) => {
          const val = simWeights[c.id] ?? 0;
          const base = baselineL1[c.id] ?? 0;
          const deltaPct = (val - base) * 100;
          return (
            <div key={c.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-semibold text-slate-800">
                  <span className="font-mono text-[#0F2A4A] mr-1">{c.code}</span>
                  {c.name}
                </span>
                <span className="font-mono font-bold text-[#0F2A4A] tabular-nums">
                  {(val * 100).toFixed(0)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={Math.round(val * 100)}
                onChange={(e) => {
                  const nextW = Number(e.target.value) / 100;
                  setSimWeights((prev) => redistributeLevel1Weights(prev, c.id, nextW));
                }}
                className="mt-2 w-full accent-[#0F2A4A] cursor-pointer"
                aria-label={`Simulate weight for ${c.name}`}
              />
              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                <span>AHP baseline: {(base * 100).toFixed(1)}%</span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    Math.abs(deltaPct) < 0.5
                      ? 'text-slate-400'
                      : deltaPct > 0
                        ? 'text-emerald-700'
                        : 'text-rose-700'
                  }`}
                >
                  {deltaPct >= 0 ? '+' : ''}
                  {deltaPct.toFixed(1)}%
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Simulated Top Picks */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {(
          [
            { key: 'ahp', label: 'AHP #1 Pick', id: scenario.comparison.topPicks.ahp, changed: scenario.changedMethods.ahp },
            { key: 'topsis', label: 'TOPSIS #1 Pick', id: scenario.comparison.topPicks.topsis, changed: scenario.changedMethods.topsis },
            { key: 'saw', label: 'SAW #1 Pick', id: scenario.comparison.topPicks.saw, changed: scenario.changedMethods.saw },
          ] as const
        ).map((m) => {
          const alt = altById[m.id];
          return (
            <div
              key={m.key}
              className={`rounded-xl border p-3.5 ${
                m.changed
                  ? 'border-amber-300 bg-amber-50/80 ring-1 ring-amber-200'
                  : 'border-slate-200 bg-slate-50/60'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-500">
                <span>{m.label}</span>
                {m.changed ? (
                  <span className="text-amber-900">Changed!</span>
                ) : (
                  <span className="text-emerald-700">Stable</span>
                )}
              </div>
              <div className="mt-1 text-sm font-bold text-[#0F2A4A] truncate">
                {alt ? `${alt.code} · ${alt.name}` : '—'}
              </div>
            </div>
          );
        })}
      </div>

      {/* Rank Delta Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
              <th className="px-3 py-2 text-left">Kos Alternative</th>
              <th className="px-3 py-2 text-center">AHP Rank (Δ)</th>
              <th className="px-3 py-2 text-center">TOPSIS Rank (Δ)</th>
              <th className="px-3 py-2 text-center">SAW Rank (Δ)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {scenario.comparison.rows.map((row) => {
              const base = baseRowById[row.alternativeId];
              const renderDelta = (simRank: number, baseRank?: number) => {
                const diff = (baseRank ?? simRank) - simRank; // positive means moved UP
                return (
                  <div className="inline-flex items-center gap-1.5">
                    <RankBadge rank={simRank} compact />
                    {diff > 0 ? (
                      <span className="inline-flex items-center text-[11px] font-semibold text-emerald-700">
                        <ArrowUp className="h-3 w-3" />
                        {diff}
                      </span>
                    ) : diff < 0 ? (
                      <span className="inline-flex items-center text-[11px] font-semibold text-rose-700">
                        <ArrowDown className="h-3 w-3" />
                        {Math.abs(diff)}
                      </span>
                    ) : (
                      <span className="inline-flex items-center text-slate-300">
                        <Minus className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                );
              };
              return (
                <tr key={row.alternativeId} className="hover:bg-slate-50">
                  <td className="px-3 py-2 font-medium text-slate-800">
                    <span className="font-mono font-bold text-[#0F2A4A] mr-1.5">{row.code}</span>
                    {row.name}
                  </td>
                  <td className="px-3 py-2 text-center">
                    {renderDelta(row.ahpRank, base?.ahpRank)}
                  </td>
                  <td className="px-3 py-2 text-center">
                    {renderDelta(row.topsisRank, base?.topsisRank)}
                  </td>
                  <td className="px-3 py-2 text-center">
                    {renderDelta(row.sawRank, base?.sawRank)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
