import { AlertTriangle } from 'lucide-react';
import type { InconsistencyHint, PairwiseMap } from '../../types/dss';
import { SAATY_SCALE } from '../../engine/ahp';
import { pairKey } from '../../data/ugmKosDataset';

export interface PairItem {
  id: string;
  code: string;
  name: string;
}

const SLIDER_VALUES = [...SAATY_SCALE].reverse(); // [9, 8, ..., 2, 1, 1/2, ..., 1/9]

const INTENSITY_LABEL: Record<number, string> = {
  1: 'Equally important',
  2: 'Weakly more important',
  3: 'Moderately more important',
  4: 'Moderate-to-strongly more important',
  5: 'Strongly more important',
  6: 'Strong-to-very strongly more important',
  7: 'Very strongly more important',
  8: 'Very-to-extremely more important',
  9: 'Extremely more important',
};

export function formatSaatyFraction(val: number): string {
  if (Math.abs(val - 1) < 1e-6) return '1';
  if (val > 1) return `${Math.round(val)}`;
  return `1/${Math.round(1 / val)}`;
}

function getSliderIndex(value: number): number {
  let bestIdx = 8;
  let bestDist = Infinity;
  SLIDER_VALUES.forEach((sv, idx) => {
    const dist = Math.abs(Math.log(value) - Math.log(sv));
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = idx;
    }
  });
  return bestIdx;
}

function describeJudgment(nameA: string, nameB: string, val: number): string {
  if (Math.abs(val - 1) < 1e-6) {
    return `${nameA} and ${nameB} are equally important (1 : 1)`;
  }
  if (val > 1) {
    const mag = Math.round(val);
    return `${nameA} is ${mag}× (${INTENSITY_LABEL[mag] ?? 'more important'}) than ${nameB}`;
  }
  const mag = Math.round(1 / val);
  return `${nameB} is ${mag}× (${INTENSITY_LABEL[mag] ?? 'more important'}) than ${nameA}`;
}

interface PairwiseSliderListProps {
  items: PairItem[];
  pairs: PairwiseMap;
  topInconsistentPair: InconsistencyHint | null;
  isConsistent: boolean;
  onChangePair: (idA: string, idB: string, value: number) => void;
}

export function PairwiseSliderList({
  items,
  pairs,
  topInconsistentPair,
  isConsistent,
  onChangePair,
}: PairwiseSliderListProps) {
  const pairRows: { a: PairItem; b: PairItem; value: number; isOffender: boolean }[] = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i];
      const b = items[j];
      const fwd = pairs[pairKey(a.id, b.id)];
      const rev = pairs[pairKey(b.id, a.id)];
      const val =
        typeof fwd === 'number' && fwd > 0
          ? fwd
          : typeof rev === 'number' && rev > 0
            ? 1 / rev
            : 1;
      const isOffender =
        !isConsistent &&
        topInconsistentPair !== null &&
        ((topInconsistentPair.idA === a.id && topInconsistentPair.idB === b.id) ||
          (topInconsistentPair.idA === b.id && topInconsistentPair.idB === a.id));
      pairRows.push({ a, b, value: val, isOffender });
    }
  }

  return (
    <div className="space-y-2.5">
      {pairRows.map(({ a, b, value, isOffender }) => {
        const idx = getSliderIndex(value);
        return (
          <div
            key={`${a.id}__${b.id}`}
            className={`rounded-xl border p-3 transition ${
              isOffender
                ? 'border-amber-400 bg-amber-50/70 ring-1 ring-amber-300'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[#0F2A4A]">
                <span className="rounded bg-[#0F2A4A]/10 px-1.5 py-0.5 font-mono text-[11px]">
                  {a.code}
                </span>
                <span>{a.name}</span>
              </div>

              <div className="flex items-center gap-2">
                {isOffender && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-200/80 px-2 py-0.5 text-[10px] font-bold text-amber-950">
                    <AlertTriangle className="h-3 w-3" /> Highest inconsistency
                  </span>
                )}
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-800">
                  A({a.code},{b.code}) = {formatSaatyFraction(value)}
                </span>
              </div>

              <div className="flex items-center gap-1.5 font-semibold text-[#0F2A4A]">
                <span>{b.name}</span>
                <span className="rounded bg-[#0F2A4A]/10 px-1.5 py-0.5 font-mono text-[11px]">
                  {b.code}
                </span>
              </div>
            </div>

            <div className="mt-2.5 flex items-center gap-3">
              <span className="w-7 text-right font-mono text-[10px] font-semibold text-slate-500">
                9←
              </span>
              <input
                type="range"
                min={0}
                max={SLIDER_VALUES.length - 1}
                step={1}
                value={idx}
                onChange={(e) => onChangePair(a.id, b.id, SLIDER_VALUES[Number(e.target.value)])}
                className="w-full accent-[#0F2A4A] cursor-pointer"
                aria-label={`Compare ${a.name} versus ${b.name}`}
              />
              <span className="w-7 font-mono text-[10px] font-semibold text-slate-500">→9</span>
            </div>

            <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
              <span>{describeJudgment(a.name, b.name, value)}</span>
              <span className="hidden sm:inline font-mono text-[10px] text-slate-400">
                9 · 7 · 5 · 3 · 1 · 3 · 5 · 7 · 9
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
