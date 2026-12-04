import { useDss } from '../../store/useDssStore';

export function PrintReportView() {
  const { state, derived } = useDss();
  const { hierarchy } = derived.ahp;
  const cmp = derived.comparison;

  if (!cmp) return null;

  return (
    <div className="hidden print-only space-y-6 p-2 text-black">
      <div className="border-b-2 border-black pb-3">
        <h1 className="text-xl font-bold">
          UGM Student Accommodation Decision Support System (IDSS) Report
        </h1>
        <p className="text-xs mt-1">
          Methods: Multi-Level AHP + TOPSIS + SAW · Generated {new Date().toLocaleString()}
        </p>
      </div>

      <div>
        <h2 className="text-sm font-bold uppercase mb-2">1. AHP Weights &amp; Consistency Summary</h2>
        <p className="text-xs mb-2 font-mono">
          CR₁ = {hierarchy.level1.cr.toFixed(4)} | CIH₂ = {hierarchy.cih2.toFixed(4)} | RIH₂ ={' '}
          {hierarchy.rih2.toFixed(4)} | CRH₂ = {hierarchy.crh2.toFixed(4)} (
          {hierarchy.isHierarchyConsistent ? 'CONSISTENT ≤ 0.10' : 'INCONSISTENT > 0.10'})
        </p>
        <table className="w-full border-collapse border border-slate-400 text-xs">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-400 px-2 py-1 text-left">Code</th>
              <th className="border border-slate-400 px-2 py-1 text-left">Leaf Criterion</th>
              <th className="border border-slate-400 px-2 py-1 text-left">Type</th>
              <th className="border border-slate-400 px-2 py-1 text-right">Global Weight</th>
            </tr>
          </thead>
          <tbody>
            {derived.leafCriteria.map((l) => (
              <tr key={l.id}>
                <td className="border border-slate-400 px-2 py-1 font-mono">{l.code}</td>
                <td className="border border-slate-400 px-2 py-1">
                  {l.parentName ? `${l.parentName} → ${l.name}` : l.name}
                </td>
                <td className="border border-slate-400 px-2 py-1 capitalize">{l.type}</td>
                <td className="border border-slate-400 px-2 py-1 text-right font-mono">
                  {((hierarchy.globalLeafWeights[l.id] ?? 0) * 100).toFixed(2)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div>
        <h2 className="text-sm font-bold uppercase mb-2">
          2. Side-by-Side Ranking Comparison (AHP vs. TOPSIS vs. SAW)
        </h2>
        <p className="text-xs mb-2 font-mono">
          Consensus: {cmp.consensusLevel.toUpperCase()} | Spearman ρ (AHP–TOPSIS:{' '}
          {cmp.spearman.ahpTopsis.toFixed(3)}, AHP–SAW: {cmp.spearman.ahpSaw.toFixed(3)},
          TOPSIS–SAW: {cmp.spearman.topsisSaw.toFixed(3)})
        </p>
        <table className="w-full border-collapse border border-slate-400 text-xs">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-400 px-2 py-1 text-left">Kos</th>
              <th className="border border-slate-400 px-2 py-1 text-left">Area</th>
              <th className="border border-slate-400 px-2 py-1 text-right">AHP (Rank)</th>
              <th className="border border-slate-400 px-2 py-1 text-right">TOPSIS (Rank)</th>
              <th className="border border-slate-400 px-2 py-1 text-right">SAW (Rank)</th>
              <th className="border border-slate-400 px-2 py-1 text-right">Avg Rank</th>
            </tr>
          </thead>
          <tbody>
            {cmp.rows.map((r) => (
              <tr key={r.alternativeId}>
                <td className="border border-slate-400 px-2 py-1">
                  {r.code} {r.name}
                </td>
                <td className="border border-slate-400 px-2 py-1">{r.area}</td>
                <td className="border border-slate-400 px-2 py-1 text-right font-mono">
                  {r.ahpScore.toFixed(4)} (#{r.ahpRank})
                </td>
                <td className="border border-slate-400 px-2 py-1 text-right font-mono">
                  {r.topsisScore.toFixed(4)} (#{r.topsisRank})
                </td>
                <td className="border border-slate-400 px-2 py-1 text-right font-mono">
                  {r.sawScore.toFixed(4)} (#{r.sawRank})
                </td>
                <td className="border border-slate-400 px-2 py-1 text-right font-mono">
                  {r.averageRank.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="text-[11px] text-slate-600 pt-2 border-t border-slate-300">
        Active alternatives: {derived.enabledAlternatives.length}/{state.alternatives.length} ·
        Preset: {state.activePresetId ?? 'Custom'}
      </div>
    </div>
  );
}
