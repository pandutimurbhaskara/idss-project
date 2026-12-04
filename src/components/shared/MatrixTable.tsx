import { useState } from 'react';
import { MousePointerClick } from 'lucide-react';
import type { CellExplanation } from '../../engine/explanations';
import { CalculationInspector } from './CalculationInspector';

interface FooterRow {
  label: string;
  values: (number | string)[];
  highlight?: boolean;
}

type SelectedCoord =
  | { kind: 'cell'; r: number; c: number }
  | { kind: 'extra'; r: number; c: number }
  | { kind: 'footer'; r: number; c: number };

interface MatrixTableProps {
  rowHeaders: string[];
  colHeaders: string[];
  colSubHeaders?: string[];
  values: number[][];
  footerRows?: FooterRow[];
  decimals?: number;
  highlightMaxPerRow?: boolean;
  rowHeaderTitle?: string;
  extraColumns?: {
    header: string;
    values: (number | string)[];
    emphasize?: boolean;
  }[];
  formatCell?: (val: number, rowIdx: number, colIdx: number) => string;
  explainCell?: (rowIdx: number, colIdx: number) => CellExplanation | null;
  explainExtraCell?: (rowIdx: number, extraIdx: number) => CellExplanation | null;
  explainFooterCell?: (footerIdx: number, colIdx: number) => CellExplanation | null;
}

export function MatrixTable({
  rowHeaders,
  colHeaders,
  colSubHeaders,
  values,
  footerRows = [],
  decimals = 4,
  highlightMaxPerRow = false,
  rowHeaderTitle = 'Alternative',
  extraColumns = [],
  formatCell,
  explainCell,
  explainExtraCell,
  explainFooterCell,
}: MatrixTableProps) {
  const [selected, setSelected] = useState<SelectedCoord | null>(null);

  const hasAnyInspector = Boolean(explainCell || explainExtraCell || explainFooterCell);

  const toggleCoord = (next: SelectedCoord) => {
    setSelected((prev) =>
      prev && prev.kind === next.kind && prev.r === next.r && prev.c === next.c ? null : next
    );
  };

  let activeExplanation: CellExplanation | null = null;
  if (selected) {
    if (selected.kind === 'cell' && explainCell && selected.r < rowHeaders.length && selected.c < colHeaders.length) {
      activeExplanation = explainCell(selected.r, selected.c);
    } else if (
      selected.kind === 'extra' &&
      explainExtraCell &&
      selected.r < rowHeaders.length &&
      selected.c < extraColumns.length
    ) {
      activeExplanation = explainExtraCell(selected.r, selected.c);
    } else if (
      selected.kind === 'footer' &&
      explainFooterCell &&
      selected.r < footerRows.length &&
      selected.c < colHeaders.length
    ) {
      activeExplanation = explainFooterCell(selected.r, selected.c);
    }
  }

  return (
    <div>
      {hasAnyInspector && (
        <div className="no-print mb-1.5 flex items-center justify-end gap-1.5 text-[11px] text-slate-500">
          <MousePointerClick className="h-3.5 w-3.5 text-[#C99700]" />
          <span>Click any calculated cell to inspect its step-by-step formula</span>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-[#0F2A4A] text-white">
              <th className="sticky left-0 z-10 bg-[#0F2A4A] px-3.5 py-2.5 text-left text-xs font-semibold tracking-wide uppercase">
                {rowHeaderTitle}
              </th>
              {colHeaders.map((header, j) => (
                <th
                  key={`${header}-${j}`}
                  className="px-3 py-2.5 text-right text-xs font-semibold tracking-wide whitespace-nowrap"
                >
                  <div>{header}</div>
                  {colSubHeaders?.[j] && (
                    <div className="mt-0.5 text-[10px] font-normal text-slate-300">
                      {colSubHeaders[j]}
                    </div>
                  )}
                </th>
              ))}
              {extraColumns.map((col, idx) => (
                <th
                  key={`extra-h-${idx}`}
                  className="border-l border-white/15 px-3 py-2.5 text-right text-xs font-semibold tracking-wide whitespace-nowrap text-amber-200"
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rowHeaders.map((rowLabel, i) => {
              const row = values[i] ?? [];
              const rowMax = highlightMaxPerRow && row.length > 0 ? Math.max(...row) : null;
              return (
                <tr key={`${rowLabel}-${i}`} className="hover:bg-slate-50/80 transition-colors">
                  <td className="sticky left-0 z-10 bg-white px-3.5 py-2 font-medium text-slate-800 whitespace-nowrap border-r border-slate-100">
                    {rowLabel}
                  </td>
                  {colHeaders.map((_, j) => {
                    const val = row[j] ?? 0;
                    const isMax = rowMax !== null && Math.abs(val - rowMax) < 1e-12;
                    const formatted = formatCell ? formatCell(val, i, j) : val.toFixed(decimals);
                    const clickable = Boolean(explainCell);
                    const isSelected =
                      selected?.kind === 'cell' && selected.r === i && selected.c === j;

                    return (
                      <td
                        key={`cell-${i}-${j}`}
                        onClick={clickable ? () => toggleCoord({ kind: 'cell', r: i, c: j }) : undefined}
                        title={clickable ? 'Click to inspect calculation' : undefined}
                        className={`px-3 py-2 text-right font-mono text-xs tabular-nums whitespace-nowrap transition ${
                          isSelected
                            ? 'bg-[#0F2A4A] text-amber-200 font-bold ring-2 ring-inset ring-[#C99700]'
                            : isMax
                              ? 'bg-amber-50 font-semibold text-[#0F2A4A]'
                              : 'text-slate-700'
                        } ${
                          clickable
                            ? 'cursor-pointer hover:bg-sky-50 hover:text-[#0F2A4A] underline decoration-dotted decoration-slate-300 underline-offset-4'
                            : ''
                        }`}
                      >
                        {formatted}
                      </td>
                    );
                  })}
                  {extraColumns.map((col, idx) => {
                    const raw = col.values[i];
                    const formatted = typeof raw === 'number' ? raw.toFixed(decimals) : raw ?? '—';
                    const clickable = Boolean(explainExtraCell);
                    const isSelected =
                      selected?.kind === 'extra' && selected.r === i && selected.c === idx;

                    return (
                      <td
                        key={`extra-${i}-${idx}`}
                        onClick={
                          clickable ? () => toggleCoord({ kind: 'extra', r: i, c: idx }) : undefined
                        }
                        title={clickable ? 'Click to inspect calculation' : undefined}
                        className={`border-l border-slate-100 px-3 py-2 text-right font-mono text-xs tabular-nums whitespace-nowrap transition ${
                          isSelected
                            ? 'bg-[#0F2A4A] text-amber-200 font-bold ring-2 ring-inset ring-[#C99700]'
                            : col.emphasize
                              ? 'bg-slate-50 font-bold text-[#0F2A4A]'
                              : 'font-medium text-slate-800'
                        } ${
                          clickable
                            ? 'cursor-pointer hover:bg-amber-50 hover:text-[#0F2A4A] underline decoration-dotted decoration-slate-400 underline-offset-4'
                            : ''
                        }`}
                      >
                        {formatted}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
          {footerRows.length > 0 && (
            <tfoot className="border-t-2 border-slate-200 bg-slate-50">
              {footerRows.map((fRow, fIdx) => (
                <tr
                  key={`footer-${fIdx}`}
                  className={fRow.highlight ? 'bg-amber-50/70' : 'bg-slate-50'}
                >
                  <td className="sticky left-0 z-10 bg-inherit px-3.5 py-2 text-xs font-semibold text-[#0F2A4A] whitespace-nowrap border-r border-slate-200">
                    {fRow.label}
                  </td>
                  {fRow.values.map((val, j) => {
                    const clickable = Boolean(explainFooterCell);
                    const isSelected =
                      selected?.kind === 'footer' && selected.r === fIdx && selected.c === j;

                    return (
                      <td
                        key={`fcell-${fIdx}-${j}`}
                        onClick={
                          clickable
                            ? () => toggleCoord({ kind: 'footer', r: fIdx, c: j })
                            : undefined
                        }
                        title={clickable ? 'Click to inspect calculation' : undefined}
                        className={`px-3 py-2 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap transition ${
                          isSelected
                            ? 'bg-[#0F2A4A] text-amber-200 font-bold ring-2 ring-inset ring-[#C99700]'
                            : 'text-slate-800'
                        } ${
                          clickable
                            ? 'cursor-pointer hover:bg-amber-100 hover:text-[#0F2A4A] underline decoration-dotted decoration-slate-400 underline-offset-4'
                            : ''
                        }`}
                      >
                        {typeof val === 'number' ? val.toFixed(decimals) : val}
                      </td>
                    );
                  })}
                  {extraColumns.map((_, idx) => (
                    <td
                      key={`fextra-${fIdx}-${idx}`}
                      className="border-l border-slate-200 px-3 py-2"
                    />
                  ))}
                </tr>
              ))}
            </tfoot>
          )}
        </table>
      </div>

      {activeExplanation && (
        <CalculationInspector
          explanation={activeExplanation}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
