import { BookOpen } from 'lucide-react';
import { MathTex } from './MathTex';

interface FormulaBannerProps {
  title: string;
  formula?: string;
  formulaLatex?: string;
  slideRef: string;
  description?: string;
}

export function FormulaBanner({
  title,
  formula,
  formulaLatex,
  slideRef,
  description,
}: FormulaBannerProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/90 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[#0F2A4A]" />
          <span className="text-xs font-semibold tracking-wide text-[#0F2A4A] uppercase">
            {title}
          </span>
        </div>
        <span className="rounded-full bg-[#0F2A4A]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#0F2A4A]">
          {slideRef}
        </span>
      </div>
      <div className="mt-2 bg-white border border-slate-200/80 rounded-lg px-3.5 py-2 text-slate-900 overflow-x-auto">
        {formulaLatex ? (
          <MathTex tex={formulaLatex} displayMode className="text-sm" />
        ) : (
          <div className="font-mono text-xs font-medium text-slate-800">{formula}</div>
        )}
      </div>
      {description && <p className="mt-1.5 text-xs text-slate-600">{description}</p>}
    </div>
  );
}
