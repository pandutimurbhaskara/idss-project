interface RankBadgeProps {
  rank: number;
  compact?: boolean;
}

export function RankBadge({ rank, compact = false }: RankBadgeProps) {
  const styles =
    rank === 1
      ? 'bg-amber-100 text-amber-900 border-amber-300 ring-1 ring-amber-200'
      : rank === 2
        ? 'bg-slate-200/80 text-slate-800 border-slate-300'
        : rank === 3
          ? 'bg-orange-100/80 text-orange-900 border-orange-200'
          : 'bg-slate-100 text-slate-600 border-slate-200';

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full border font-mono font-semibold tabular-nums ${styles} ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
      }`}
    >
      #{rank}
    </span>
  );
}
