interface FooterRow {
  label: string;
  values: (number | string)[];
  highlight?: boolean;
}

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
}: MatrixTableProps) {
  return (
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
                  return (
                    <td
                      key={`cell-${i}-${j}`}
                      className={`px-3 py-2 text-right font-mono text-xs tabular-nums whitespace-nowrap ${
                        isMax ? 'bg-amber-50 font-semibold text-[#0F2A4A]' : 'text-slate-700'
                      }`}
                    >
                      {formatted}
                    </td>
                  );
                })}
                {extraColumns.map((col, idx) => {
                  const raw = col.values[i];
                  const formatted = typeof raw === 'number' ? raw.toFixed(decimals) : raw ?? '—';
                  return (
                    <td
                      key={`extra-${i}-${idx}`}
                      className={`border-l border-slate-100 px-3 py-2 text-right font-mono text-xs tabular-nums whitespace-nowrap ${
                        col.emphasize
                          ? 'bg-slate-50 font-bold text-[#0F2A4A]'
                          : 'font-medium text-slate-800'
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
                {fRow.values.map((val, j) => (
                  <td
                    key={`fcell-${fIdx}-${j}`}
                    className="px-3 py-2 text-right font-mono text-xs font-semibold text-slate-800 tabular-nums whitespace-nowrap"
                  >
                    {typeof val === 'number' ? val.toFixed(decimals) : val}
                  </td>
                ))}
                {extraColumns.map((_, idx) => (
                  <td key={`fextra-${fIdx}-${idx}`} className="border-l border-slate-200 px-3 py-2" />
                ))}
              </tr>
            ))}
          </tfoot>
        )}
      </table>
    </div>
  );
}
