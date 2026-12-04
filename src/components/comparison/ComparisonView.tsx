import { Printer, Trophy } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useDss } from '../../store/useDssStore';
import { RankBadge } from '../shared/RankBadge';
import { SensitivityLab } from './SensitivityLab';
import { PrintReportView } from './PrintReportView';

const RADAR_COLORS = ['#0F2A4A', '#C99700', '#0284c7'];

export function ComparisonView() {
  const { state, derived } = useDss();
  const cmp = derived.comparison;
  const saw = derived.saw;

  if (!derived.canRank || !cmp || !saw) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <h2 className="text-base font-bold text-[#0F2A4A]">Method Comparison Unavailable</h2>
        <p className="mt-1 text-xs text-slate-600">
          Enable at least 2 UGM kos alternatives in Tab 1 to compare AHP, TOPSIS, and SAW.
        </p>
      </div>
    );
  }

  const altById = Object.fromEntries(derived.enabledAlternatives.map((a) => [a.id, a]));
  const winnerAlt = cmp.consensusWinnerId ? altById[cmp.consensusWinnerId] : null;

  // Normalize each method's score relative to its own max (0–100%) so AHP (which sums to 1) plots cleanly alongside TOPSIS & SAW
  const maxAhp = Math.max(...cmp.rows.map((r) => r.ahpScore), 1e-9);
  const maxTopsis = Math.max(...cmp.rows.map((r) => r.topsisScore), 1e-9);
  const maxSaw = Math.max(...cmp.rows.map((r) => r.sawScore), 1e-9);

  const barData = cmp.rows.map((r) => ({
    code: r.code,
    name: `${r.code} ${r.name}`,
    AHP: Number(((r.ahpScore / maxAhp) * 100).toFixed(1)),
    TOPSIS: Number(((r.topsisScore / maxTopsis) * 100).toFixed(1)),
    SAW: Number(((r.sawScore / maxSaw) * 100).toFixed(1)),
  }));

  // Radar chart across Top-3 alternatives over Level-1 criteria using SAW-normalized 0–100% performance
  const top3 = cmp.rows.slice(0, 3);
  const altIndexMap = Object.fromEntries(derived.enabledAlternatives.map((a, idx) => [a.id, idx]));
  const leafIndexMap = Object.fromEntries(derived.leafCriteria.map((l, idx) => [l.id, idx]));

  const radarData = state.criteria.map((c) => {
    const entry: Record<string, string | number> = {
      criterion: `${c.code} ${c.name.split(' ')[0]}`,
    };
    for (const row of top3) {
      const aIdx = altIndexMap[row.alternativeId];
      if (c.subCriteria && c.subCriteria.length > 0) {
        const subVals = c.subCriteria.map(
          (s) => saw.normalizedMatrix[aIdx]?.[leafIndexMap[s.id]] ?? 0
        );
        const avg = subVals.reduce((acc, v) => acc + v, 0) / Math.max(1, subVals.length);
        entry[row.code] = Number((avg * 100).toFixed(1));
      } else {
        const val = saw.normalizedMatrix[aIdx]?.[leafIndexMap[c.id]] ?? 0;
        entry[row.code] = Number((val * 100).toFixed(1));
      }
    }
    return entry;
  });

  const consensusLabel =
    cmp.consensusLevel === 'full'
      ? 'Full Consensus (All 3 Methods Agree)'
      : cmp.consensusLevel === 'majority'
        ? 'Majority Consensus (2 of 3 Methods Agree)'
        : 'Divergent Top Picks (Trade-off Split)';

  return (
    <div className="space-y-6">
      {/* Screen-only Content */}
      <div className="no-print space-y-6">
        {/* Consensus Hero */}
        <section className="rounded-2xl border border-amber-200 bg-gradient-to-br from-[#0F2A4A] via-[#14345c] to-[#1b4475] p-6 text-white shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 px-3 py-1 text-[11px] font-bold text-amber-200">
                <Trophy className="h-3.5 w-3.5" />
                {consensusLabel}
              </div>
              <h2 className="mt-2.5 text-xl font-bold">
                {winnerAlt
                  ? `Recommended: ${winnerAlt.code} · ${winnerAlt.name} (${winnerAlt.area})`
                  : 'Compare Top Picks Across AHP, TOPSIS & SAW'}
              </h2>
              <p className="mt-1 text-xs text-slate-200 max-w-2xl">
                {winnerAlt?.notes ||
                  'Each method evaluates the exact same UGM kos attributes and global AHP weights using different normalization and aggregation geometry.'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#C99700] px-4 py-2 text-xs font-bold text-[#0F2A4A] hover:bg-amber-400 transition shadow-xs"
            >
              <Printer className="h-4 w-4" />
              Print / Save PDF Report
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(
              [
                { label: 'AHP #1 Pick', id: cmp.topPicks.ahp },
                { label: 'TOPSIS #1 Pick', id: cmp.topPicks.topsis },
                { label: 'SAW #1 Pick', id: cmp.topPicks.saw },
              ] as const
            ).map((p) => {
              const a = altById[p.id];
              return (
                <div
                  key={p.label}
                  className="rounded-xl bg-white/10 border border-white/15 px-4 py-3"
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-200">
                    {p.label}
                  </div>
                  <div className="mt-0.5 text-sm font-bold text-white truncate">
                    {a ? `${a.code} · ${a.name}` : '—'}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Spearman Correlation Strip */}
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-300 font-medium">Spearman Rank Correlation (ρ):</span>
            <span className="rounded-lg bg-white/10 px-2.5 py-1 font-mono tabular-nums">
              AHP–TOPSIS: <strong>{cmp.spearman.ahpTopsis.toFixed(3)}</strong>
            </span>
            <span className="rounded-lg bg-white/10 px-2.5 py-1 font-mono tabular-nums">
              AHP–SAW: <strong>{cmp.spearman.ahpSaw.toFixed(3)}</strong>
            </span>
            <span className="rounded-lg bg-white/10 px-2.5 py-1 font-mono tabular-nums">
              TOPSIS–SAW: <strong>{cmp.spearman.topsisSaw.toFixed(3)}</strong>
            </span>
          </div>
        </section>

        {/* Side-by-Side Ranking Table */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <div>
            <h3 className="text-sm font-bold text-[#0F2A4A]">
              Side-by-Side Ranking Comparison (AHP vs. TOPSIS vs. SAW)
            </h3>
            <p className="text-xs text-slate-500">
              Sorted by average rank across all three methods. Rank Spread = max rank − min rank.
            </p>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-[#0F2A4A] text-white">
                  <th className="px-3 py-2.5 text-left">Kos Alternative</th>
                  <th className="px-3 py-2.5 text-right">AHP Score</th>
                  <th className="px-3 py-2.5 text-center">AHP</th>
                  <th className="px-3 py-2.5 text-right">TOPSIS Vᵢ</th>
                  <th className="px-3 py-2.5 text-center">TOPSIS</th>
                  <th className="px-3 py-2.5 text-right">SAW Sᵢ</th>
                  <th className="px-3 py-2.5 text-center">SAW</th>
                  <th className="px-3 py-2.5 text-right text-amber-200">Avg Rank</th>
                  <th className="px-3 py-2.5 text-center">Spread</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {cmp.rows.map((r, idx) => (
                  <tr
                    key={r.alternativeId}
                    className={idx === 0 ? 'bg-amber-50/70 font-semibold' : 'hover:bg-slate-50'}
                  >
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span className="font-mono font-bold text-[#0F2A4A] mr-1.5">{r.code}</span>
                      <span className="text-slate-900">{r.name}</span>
                      <span className="ml-1.5 text-[11px] font-normal text-slate-500">
                        ({r.area})
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {r.ahpScore.toFixed(4)}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <RankBadge rank={r.ahpRank} compact />
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {r.topsisScore.toFixed(4)}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <RankBadge rank={r.topsisRank} compact />
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {r.sawScore.toFixed(4)}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <RankBadge rank={r.sawRank} compact />
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold tabular-nums text-[#0F2A4A]">
                      {r.averageRank.toFixed(2)}
                    </td>
                    <td className="px-3 py-2.5 text-center font-mono tabular-nums text-slate-600">
                      {r.rankSpread === 0 ? '0 (Exact)' : `±${r.rankSpread}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Visual Comparison Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-[#0F2A4A]">
              Relative Performance Across Methods (% of Method Winner)
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Each method scaled to 100% at its top alternative for apples-to-apples visual
              comparison.
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="code" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip
                    formatter={(val: number, name: string) => [`${val.toFixed(1)}%`, name]}
                    labelFormatter={(label) =>
                      barData.find((d) => d.code === label)?.name ?? String(label)
                    }
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="AHP" fill="#0F2A4A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="TOPSIS" fill="#C99700" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="SAW" fill="#0284c7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-[#0F2A4A]">Top-3 Kos Criteria Profile</h3>
            <p className="text-xs text-slate-500 mb-4">
              Normalized strength (0–100%) per Level-1 dimension (higher = better on every axis).
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#cbd5e1" />
                  <PolarAngleAxis dataKey="criterion" tick={{ fontSize: 10 }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 9 }} />
                  <Tooltip formatter={(val: number) => `${val}%`} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  {top3.map((row, idx) => (
                    <Radar
                      key={row.code}
                      name={`${row.code} ${row.name.split(' ').slice(0, 2).join(' ')}`}
                      dataKey={row.code}
                      stroke={RADAR_COLORS[idx % RADAR_COLORS.length]}
                      fill={RADAR_COLORS[idx % RADAR_COLORS.length]}
                      fillOpacity={0.18}
                    />
                  ))}
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* What-If Sensitivity Lab */}
        <SensitivityLab />
      </div>

      {/* Print-Only Academic Report */}
      <PrintReportView />
    </div>
  );
}
