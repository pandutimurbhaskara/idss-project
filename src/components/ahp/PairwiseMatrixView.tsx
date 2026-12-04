import type { InconsistencyHint } from '../../types/dss';
import { SAATY_SCALE } from '../../engine/ahp';
import { formatSaatyFraction, type PairItem } from './PairwiseSliderList';

interface PairwiseMatrixViewProps {
  items: PairItem[];
  matrix: number[][];
  columnSums: number[];
  topInconsistentPair: InconsistencyHint | null;
  isConsistent: boolean;
  onChangePair: (idA: string, idB: string, value: number) => void;
}

const SCALE_OPTIONS = [...SAATY_SCALE].reverse();

export function PairwiseMatrixView({
  items,
  matrix,
  columnSums,
  topInconsistentPair,
  isConsistent,
  onChangePair,
}: PairwiseMatrixViewProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-[#0F2A4A] text-white">
            <th className="px-3 py-2.5 text-left font-semibold">Criterion</th>
            {items.map((item) => (
              <th key={item.id} className="px-2.5 py-2.5 text-center font-mono font-semibold">
                {item.code}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((rowItem, i) => (
            <tr key={rowItem.id}>
              <td className="px-3 py-2 font-medium text-slate-800 whitespace-nowrap bg-slate-50/70 border-r border-slate-200">
                <span className="font-mono font-bold text-[#0F2A4A] mr-1.5">{rowItem.code}</span>
                {rowItem.name}
              </td>
              {items.map((colItem, j) => {
                const val = matrix[i]?.[j] ?? 1;
                const isOffender =
                  !isConsistent &&
                  topInconsistentPair !== null &&
                  ((topInconsistentPair.idA === rowItem.id && topInconsistentPair.idB === colItem.id) ||
                    (topInconsistentPair.idA === colItem.id && topInconsistentPair.idB === rowItem.id));

                if (i === j) {
                  return (
                    <td
                      key={colItem.id}
                      className="px-2.5 py-2 text-center font-mono font-bold text-slate-400 bg-slate-50"
                    >
                      1
                    </td>
                  );
                }

                if (i < j) {
                  return (
                    <td
                      key={colItem.id}
                      className={`px-2 py-1.5 text-center ${
                        isOffender ? 'bg-amber-100/80' : 'bg-amber-50/35'
                      }`}
                    >
                      <select
                        value={SCALE_OPTIONS.reduce((prev, curr) =>
                          Math.abs(Math.log(curr) - Math.log(val)) <
                          Math.abs(Math.log(prev) - Math.log(val))
                            ? curr
                            : prev
                        )}
                        onChange={(e) => onChangePair(rowItem.id, colItem.id, Number(e.target.value))}
                        className="rounded-md border border-slate-300 bg-white px-1.5 py-1 font-mono text-xs font-semibold text-[#0F2A4A] focus:border-[#0F2A4A] focus:outline-none"
                      >
                        {SCALE_OPTIONS.map((sv) => (
                          <option key={sv} value={sv}>
                            {formatSaatyFraction(sv)}
                          </option>
                        ))}
                      </select>
                    </td>
                  );
                }

                return (
                  <td
                    key={colItem.id}
                    className="px-2.5 py-2 text-center font-mono text-emerald-800 bg-emerald-50/40 tabular-nums"
                  >
                    {formatSaatyFraction(val)}
                    <span className="block text-[10px] text-slate-400">{val.toFixed(3)}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t-2 border-slate-200 bg-slate-50">
          <tr>
            <td className="px-3 py-2 font-semibold text-[#0F2A4A] border-r border-slate-200">
              Column Sum
            </td>
            {columnSums.map((sum, idx) => (
              <td
                key={idx}
                className="px-2.5 py-2 text-center font-mono font-semibold text-slate-800 tabular-nums"
              >
                {sum.toFixed(4)}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
