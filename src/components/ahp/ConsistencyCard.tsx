import { AlertTriangle, CheckCircle2, Wand2 } from 'lucide-react';
import type { AhpMatrixResult } from '../../types/dss';
import { formatSaatyFraction } from './PairwiseSliderList';

interface ConsistencyCardProps {
  title: string;
  result: AhpMatrixResult;
  labelById: Record<string, string>;
  onApplyFix: (idA: string, idB: string, suggestedValue: number) => void;
}

export function ConsistencyCard({
  title,
  result,
  labelById,
  onApplyFix,
}: ConsistencyCardProps) {
  const hint = result.topInconsistentPair;

  return (
    <div
      className={`rounded-2xl border p-4 ${
        result.isConsistent
          ? 'border-emerald-200 bg-emerald-50/60'
          : 'border-amber-300 bg-amber-50/80'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {result.isConsistent ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          )}
          <h4 className="text-xs font-bold uppercase tracking-wide text-slate-800">{title}</h4>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
            result.isConsistent
              ? 'bg-emerald-100 text-emerald-900'
              : 'bg-amber-200 text-amber-950'
          }`}
        >
          {result.isConsistent ? 'Consistent (CR ≤ 0.10)' : 'Inconsistent (CR > 0.10)'}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="rounded-xl bg-white/90 border border-slate-200/80 px-3 py-2">
          <div className="text-[10px] font-semibold uppercase text-slate-500">λmax (Eigen)</div>
          <div className="font-mono text-sm font-bold text-[#0F2A4A] tabular-nums">
            {result.lambdaMax.toFixed(4)}
          </div>
        </div>
        <div className="rounded-xl bg-white/90 border border-slate-200/80 px-3 py-2">
          <div className="text-[10px] font-semibold uppercase text-slate-500">CI = (λ−n)/(n−1)</div>
          <div className="font-mono text-sm font-bold text-[#0F2A4A] tabular-nums">
            {result.ci.toFixed(4)}
          </div>
        </div>
        <div className="rounded-xl bg-white/90 border border-slate-200/80 px-3 py-2">
          <div className="text-[10px] font-semibold uppercase text-slate-500">
            RI (n = {result.ids.length})
          </div>
          <div className="font-mono text-sm font-bold text-[#0F2A4A] tabular-nums">
            {result.ri.toFixed(2)}
          </div>
        </div>
        <div className="rounded-xl bg-white/90 border border-slate-200/80 px-3 py-2">
          <div className="text-[10px] font-semibold uppercase text-slate-500">CR = CI / RI</div>
          <div
            className={`font-mono text-sm font-bold tabular-nums ${
              result.isConsistent ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {result.cr.toFixed(4)}
          </div>
        </div>
      </div>

      {!result.isConsistent && hint && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-white px-3.5 py-2.5 text-xs">
          <div className="text-slate-700">
            Largest inconsistency in{' '}
            <span className="font-semibold text-[#0F2A4A]">
              {labelById[hint.idA] ?? hint.idA} vs. {labelById[hint.idB] ?? hint.idB}
            </span>{' '}
            (current <span className="font-mono font-bold">{formatSaatyFraction(hint.currentValue)}</span>
            , consistent target ≈{' '}
            <span className="font-mono font-bold text-emerald-700">
              {formatSaatyFraction(hint.suggestedValue)}
            </span>
            ).
          </div>
          <button
            type="button"
            onClick={() => onApplyFix(hint.idA, hint.idB, hint.suggestedValue)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2A4A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#173a63]"
          >
            <Wand2 className="h-3.5 w-3.5" />
            Apply Suggested Fix
          </button>
        </div>
      )}
    </div>
  );
}
