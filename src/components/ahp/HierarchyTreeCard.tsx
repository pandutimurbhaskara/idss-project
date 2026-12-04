import type { Criterion, MultiLevelAhpResult } from '../../types/dss';

interface HierarchyTreeCardProps {
  criteria: Criterion[];
  hierarchy: MultiLevelAhpResult;
}

export function HierarchyTreeCard({ criteria, hierarchy }: HierarchyTreeCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#0F2A4A]">
            AHP Multi-Level Hierarchy &amp; Global Weights
          </h3>
          <p className="text-xs text-slate-500">
            Goal (100%) → Level-1 Criteria → Level-2 Walking-Radius Sub-Criteria (IDSS 09 Slide 30)
          </p>
        </div>
        <div
          className={`rounded-xl border px-3 py-1.5 text-xs font-mono font-semibold tabular-nums ${
            hierarchy.isHierarchyConsistent
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-amber-300 bg-amber-50 text-amber-950'
          }`}
        >
          CIH₂ = {hierarchy.cih2.toFixed(4)} · RIH₂ = {hierarchy.rih2.toFixed(4)} · CRH₂ ={' '}
          {hierarchy.crh2.toFixed(4)}
        </div>
      </div>

      {/* Level 0 Goal */}
      <div className="flex justify-center">
        <div className="rounded-xl bg-[#0F2A4A] px-5 py-2.5 text-center text-white shadow-xs">
          <div className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
            Level 0 · Goal
          </div>
          <div className="text-xs font-bold">Choose Best Student Kos Near UGM (100%)</div>
        </div>
      </div>

      {/* Level 1 Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {criteria.map((c, idx) => {
          const w1 = hierarchy.level1.priorityVector[idx] ?? 0;
          const subRes = hierarchy.subResults[c.id];
          return (
            <div
              key={c.id}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#0F2A4A]">{c.code}</span>
                  <span className="rounded-full bg-[#0F2A4A] px-2 py-0.5 font-mono text-xs font-bold text-white tabular-nums">
                    {(w1 * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="mt-1 text-xs font-semibold text-slate-900">{c.name}</div>
                <div className="mt-0.5 text-[11px] text-slate-500 capitalize">
                  {c.type} · {c.unit}
                </div>
              </div>

              {c.subCriteria && c.subCriteria.length > 0 && subRes && (
                <div className="mt-3 pt-2.5 border-t border-slate-200 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                    Level-2 Sub-Criteria (Local → Global)
                  </div>
                  {c.subCriteria.map((s, sIdx) => {
                    const localW = subRes.priorityVector[sIdx] ?? 0;
                    const globalW = hierarchy.globalLeafWeights[s.id] ?? 0;
                    return (
                      <div
                        key={s.id}
                        className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 text-[11px] border border-slate-200/70"
                      >
                        <span className="truncate font-medium text-slate-700">
                          <span className="font-mono text-[#0F2A4A] mr-1">{s.code}</span>
                          {s.name}
                        </span>
                        <span className="font-mono tabular-nums text-slate-600 shrink-0 ml-2">
                          {(localW * 100).toFixed(1)}% →{' '}
                          <strong className="text-[#0F2A4A]">{(globalW * 100).toFixed(1)}%</strong>
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
