import { Calculator, X } from 'lucide-react';
import type { CellExplanation } from '../../engine/explanations';
import { MathTex } from './MathTex';

interface CalculationInspectorProps {
  explanation: CellExplanation;
  onClose: () => void;
}

export function CalculationInspector({ explanation, onClose }: CalculationInspectorProps) {
  return (
    <div className="mt-2.5 rounded-xl border border-[#0F2A4A]/25 bg-gradient-to-br from-slate-50 via-white to-amber-50/40 p-4 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#0F2A4A] text-[#C99700]">
            <Calculator className="h-3.5 w-3.5" />
          </span>
          <div>
            <div className="text-xs font-bold text-[#0F2A4A]">{explanation.title}</div>
            <div className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
              Step-by-step LaTeX calculation breakdown
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          aria-label="Close calculation breakdown"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-1 md:grid-cols-12 gap-2.5 text-xs">
        <div className="md:col-span-4 rounded-lg border border-slate-200 bg-white px-3 py-2.5 overflow-x-auto">
          <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400 mb-1">
            Formula
          </div>
          <MathTex tex={explanation.formulaLatex} displayMode className="text-sm text-[#0F2A4A]" />
        </div>

        <div className="md:col-span-6 rounded-lg border border-slate-200 bg-white px-3 py-2.5 overflow-x-auto">
          <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400 mb-1">
            Numerical Substitution
          </div>
          <MathTex
            tex={explanation.substitutionLatex}
            displayMode
            className="text-xs text-slate-900"
          />
        </div>

        <div className="md:col-span-2 rounded-lg border border-amber-300 bg-amber-50/80 px-3 py-2.5 flex flex-col justify-center">
          <div className="text-[10px] font-bold uppercase tracking-wide text-amber-900">Result</div>
          <div className="mt-0.5 font-mono text-base font-bold text-[#0F2A4A] tabular-nums">
            {explanation.result}
          </div>
        </div>
      </div>

      {explanation.note && (
        <p className="mt-2 text-[11px] text-slate-600">{explanation.note}</p>
      )}
    </div>
  );
}
