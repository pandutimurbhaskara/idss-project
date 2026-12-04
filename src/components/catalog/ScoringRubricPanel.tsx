import { useState } from 'react';
import { ChevronDown, ChevronUp, ClipboardList, ShieldCheck, Wrench } from 'lucide-react';
import { SCORING_RUBRICS } from '../../data/scoringRubrics';

export function ScoringRubricPanel() {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50/80 transition"
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0F2A4A]/10 text-[#0F2A4A]">
            <ClipboardList className="h-4 w-4" />
          </span>
          <div>
            <div className="text-xs font-bold text-[#0F2A4A]">
              C4 (Room &amp; Building Facilities) &amp; C5 (Security &amp; Environment) 1–10 Scoring
              Rubric
            </div>
            <p className="text-[11px] text-slate-500">
              See the quantitative point weights behind every 1–10 score — or click any C4/C5 cell
              in the table below for that kos&apos;s exact reasoning.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shrink-0">
          {open ? (
            <>
              Hide Rubric <ChevronUp className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              Show Rubric <ChevronDown className="h-3.5 w-3.5" />
            </>
          )}
        </span>
      </button>

      {open && (
        <div className="border-t border-slate-200 bg-slate-50/60 p-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
          {(
            [
              { rubric: SCORING_RUBRICS.facilities, Icon: Wrench, accent: 'text-sky-700 bg-sky-50 border-sky-200' },
              { rubric: SCORING_RUBRICS.security, Icon: ShieldCheck, accent: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
            ] as const
          ).map(({ rubric, Icon, accent }) => (
            <div
              key={rubric.criterionId}
              className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center justify-center rounded-lg border p-1.5 ${accent}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <div className="text-xs font-bold text-[#0F2A4A]">
                      {rubric.code} · {rubric.title}
                    </div>
                    <p className="text-[11px] text-slate-500">{rubric.summary}</p>
                  </div>
                </div>
                <span className="rounded-full bg-[#0F2A4A] px-2 py-0.5 font-mono text-[11px] font-bold text-white shrink-0">
                  Max {rubric.maxScore.toFixed(1)}
                </span>
              </div>

              <div className="divide-y divide-slate-100 rounded-lg border border-slate-100">
                {rubric.items.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-3 px-2.5 py-1.5 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-800">{item.label}</span>
                      <span className="block text-[11px] text-slate-500">{item.detail}</span>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#0F2A4A] bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5 shrink-0 tabular-nums">
                      +{item.points.toFixed(1)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
