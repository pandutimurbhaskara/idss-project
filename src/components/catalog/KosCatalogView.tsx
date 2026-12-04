import { useMemo, useState } from 'react';
import {
  Bus,
  Cross,
  Edit3,
  Info,
  Landmark,
  MapPin,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Trophy,
  Utensils,
  X,
} from 'lucide-react';
import { getNextAlternativeIdAndCode, useDss } from '../../store/useDssStore';
import type { GenderType, KosAlternative, LeafCriterion } from '../../types/dss';
import { SCORING_RUBRICS } from '../../data/scoringRubrics';
import { RankBadge } from '../shared/RankBadge';
import { KosFormModal } from './KosFormModal';
import { CriteriaManagerModal } from './CriteriaManagerModal';
import { ScoringRubricPanel } from './ScoringRubricPanel';

function formatLeafValue(leaf: LeafCriterion, val: number): string {
  if (leaf.id === 'monthlyRent') return `Rp ${Math.round(val).toLocaleString('id-ID')}`;
  if (leaf.id === 'distanceToUgm') return `${val.toFixed(2)} km`;
  if (leaf.id === 'roomSize') return `${val} m²`;
  if (leaf.max === 10) return `${val.toFixed(1)}/10`;
  return Number.isInteger(val) ? String(val) : val.toFixed(2);
}

const SUB_BADGE_STYLE: Record<string, { bg: string; icon: typeof Bus }> = {
  busStops: { bg: 'bg-sky-50 border-sky-200/80 text-sky-800', icon: Bus },
  healthFacilities: { bg: 'bg-rose-50 border-rose-200/80 text-rose-800', icon: Cross },
  masjidNearby: { bg: 'bg-emerald-50 border-emerald-200/80 text-emerald-800', icon: Landmark },
  warungNearby: { bg: 'bg-amber-50 border-amber-200/80 text-amber-800', icon: Utensils },
};

interface KosCatalogViewProps {
  onNavigateToComparison: () => void;
  onInspectOnMap: (altId: string) => void;
}

export function KosCatalogView({
  onNavigateToComparison,
  onInspectOnMap,
}: KosCatalogViewProps) {
  const { state, dispatch, derived } = useDss();
  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState('ALL');
  const [genderFilter, setGenderFilter] = useState<'ALL' | GenderType>('ALL');
  const [editingKos, setEditingKos] = useState<KosAlternative | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCriteriaModal, setShowCriteriaModal] = useState(false);
  const [scoreInspect, setScoreInspect] = useState<{
    altId: string;
    criterionId: 'facilities' | 'security';
  } | null>(null);

  const areas = useMemo(
    () => Array.from(new Set(state.alternatives.map((a) => a.area))).sort(),
    [state.alternatives]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.alternatives.filter((a) => {
      if (areaFilter !== 'ALL' && a.area !== areaFilter) return false;
      if (genderFilter !== 'ALL' && a.genderType !== genderFilter) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.area.toLowerCase().includes(q) ||
        a.code.toLowerCase().includes(q) ||
        a.notes.toLowerCase().includes(q)
      );
    });
  }, [state.alternatives, search, areaFilter, genderFilter]);

  const rankLookup = useMemo(() => {
    const map: Record<string, { ahp: number; topsis: number; saw: number }> = {};
    if (derived.comparison) {
      for (const r of derived.comparison.rows) {
        map[r.alternativeId] = { ahp: r.ahpRank, topsis: r.topsisRank, saw: r.sawRank };
      }
    }
    return map;
  }, [derived.comparison]);

  const topWinner = useMemo(() => {
    const winnerId =
      derived.comparison?.consensusWinnerId ?? derived.comparison?.topPicks.topsis ?? null;
    if (!winnerId) return null;
    return state.alternatives.find((a) => a.id === winnerId) ?? null;
  }, [derived.comparison, state.alternatives]);

  const nextIdentity = useMemo(
    () => getNextAlternativeIdAndCode(state.alternatives),
    [state.alternatives]
  );

  const mainLeaves = useMemo(
    () => derived.leafCriteria.filter((l) => !l.parentId),
    [derived.leafCriteria]
  );

  const parentGroups = useMemo(
    () => state.criteria.filter((c) => c.subCriteria && c.subCriteria.length > 0),
    [state.criteria]
  );

  const inspectedAlt = scoreInspect
    ? state.alternatives.find((a) => a.id === scoreInspect.altId) ?? null
    : null;

  return (
    <div className="space-y-5">
      {/* KPI Header */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Active Alternatives
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#0F2A4A] tabular-nums">
              {derived.enabledAlternatives.length}
            </span>
            <span className="text-xs text-slate-500">
              of {state.alternatives.length} UGM kos enabled
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Toggle checkboxes below to include or exclude kos from live ranking.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Criteria Hierarchy
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#0F2A4A] tabular-nums">
              {state.criteria.length} Main
            </span>
            <span className="text-xs text-slate-500">
              → {derived.leafCriteria.length} leaf parameters
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Click any C4/C5 score for its verbal &amp; quantitative reasoning.
          </p>
        </div>

        <button
          type="button"
          onClick={onNavigateToComparison}
          className="text-left rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/90 to-white p-4 shadow-xs hover:border-amber-300 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-amber-900">
              Top Recommendation
            </span>
            <Trophy className="h-4 w-4 text-[#C99700]" />
          </div>
          {topWinner && derived.comparison ? (
            <>
              <div className="mt-1 truncate text-lg font-bold text-[#0F2A4A]">
                {topWinner.code} · {topWinner.name}
              </div>
              <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-600">
                <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900 capitalize">
                  {derived.comparison.consensusLevel} consensus
                </span>
                <span>Click to compare methods →</span>
              </div>
            </>
          ) : (
            <div className="mt-1 text-sm font-medium text-slate-600">
              Enable at least 2 kos to rank
            </div>
          )}
        </button>
      </div>

      {/* C4 & C5 Quantitative Rubric Guide */}
      <ScoringRubricPanel />

      {/* Controls Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
            <div className="relative flex-1 max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search kos name, area, or notes..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F2A4A] focus:outline-none"
              />
            </div>

            <select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#0F2A4A] focus:outline-none"
            >
              <option value="ALL">All UGM Areas</option>
              {areas.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>

            <select
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value as 'ALL' | GenderType)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#0F2A4A] focus:outline-none"
            >
              <option value="ALL">All Types</option>
              <option value="Putra">Putra</option>
              <option value="Putri">Putri</option>
              <option value="Campur">Campur</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCriteriaModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Manage Criteria
            </button>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2A4A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#173a63] shadow-xs transition"
            >
              <Plus className="h-4 w-4" />
              Add Kos
            </button>
          </div>
        </div>

        {/* Dynamic Kos Table */}
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#0F2A4A] text-white">
                <th className="px-3 py-2.5 text-center w-10">Use</th>
                <th className="px-3 py-2.5">Kos Alternative</th>
                {mainLeaves.map((leaf) => (
                  <th key={leaf.id} className="px-3 py-2.5 text-right whitespace-nowrap">
                    <div>
                      <span className="font-mono text-amber-200 mr-1">{leaf.code}</span>
                      {leaf.name}
                    </div>
                    <div className="text-[10px] font-normal text-slate-300 capitalize">
                      {leaf.type} · {leaf.unit}
                    </div>
                  </th>
                ))}
                {parentGroups.map((parent) => (
                  <th key={parent.id} className="px-3 py-2.5 whitespace-nowrap">
                    <div>
                      <span className="font-mono text-amber-200 mr-1">{parent.code}</span>
                      {parent.name}
                    </div>
                    <div className="text-[10px] font-normal text-slate-300">{parent.unit}</div>
                  </th>
                ))}
                <th className="px-3 py-2.5 text-center whitespace-nowrap">AHP / TOPSIS / SAW</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filtered.map((alt) => {
                const ranks = rankLookup[alt.id];
                return (
                  <tr
                    key={alt.id}
                    className={`transition ${
                      alt.enabled ? 'hover:bg-slate-50/90' : 'bg-slate-50/70 opacity-55'
                    }`}
                  >
                    <td className="px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={alt.enabled}
                        onChange={() =>
                          dispatch({ type: 'TOGGLE_ALTERNATIVE', alternativeId: alt.id })
                        }
                        className="h-4 w-4 rounded border-slate-300 text-[#0F2A4A] focus:ring-[#0F2A4A]"
                        aria-label={`Include ${alt.name}`}
                      />
                    </td>
                    <td className="px-3 py-3 min-w-[200px]">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[#0F2A4A]/10 px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#0F2A4A]">
                          {alt.code}
                        </span>
                        <span className="font-semibold text-slate-900">{alt.name}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-0.5">
                          <MapPin className="h-3 w-3 text-slate-400" />
                          {alt.area}
                        </span>
                        <span>·</span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.2 text-[10px] font-medium text-slate-700">
                          {alt.genderType}
                        </span>
                      </div>
                      {alt.notes && (
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">
                          {alt.notes}
                        </p>
                      )}
                    </td>

                    {mainLeaves.map((leaf) => {
                      const val = alt.values[leaf.id];
                      const isRubricLeaf = leaf.id === 'facilities' || leaf.id === 'security';
                      const isSelectedNote =
                        scoreInspect?.altId === alt.id && scoreInspect.criterionId === leaf.id;

                      if (isRubricLeaf) {
                        const critKey = leaf.id as 'facilities' | 'security';
                        return (
                          <td
                            key={leaf.id}
                            className="px-3 py-3 text-right whitespace-nowrap"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setScoreInspect((prev) =>
                                  prev && prev.altId === alt.id && prev.criterionId === critKey
                                    ? null
                                    : { altId: alt.id, criterionId: critKey }
                                )
                              }
                              title="Click to inspect score reasoning & rubric"
                              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-mono text-xs tabular-nums transition ${
                                isSelectedNote
                                  ? 'bg-[#0F2A4A] text-amber-200 font-bold ring-1 ring-[#C99700]'
                                  : 'bg-slate-50 text-slate-800 hover:bg-amber-50 hover:text-[#0F2A4A] border border-slate-200/80'
                              }`}
                            >
                              <span>{typeof val === 'number' ? formatLeafValue(leaf, val) : '—'}</span>
                              <Info className="h-3 w-3 opacity-70" />
                            </button>
                          </td>
                        );
                      }

                      return (
                        <td
                          key={leaf.id}
                          className="px-3 py-3 text-right font-mono text-slate-800 whitespace-nowrap tabular-nums"
                        >
                          {typeof val === 'number' ? formatLeafValue(leaf, val) : '—'}
                        </td>
                      );
                    })}

                    {parentGroups.map((parent) => (
                      <td key={parent.id} className="px-3 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(parent.subCriteria ?? []).map((sub) => {
                            const style = SUB_BADGE_STYLE[sub.id];
                            const Icon = style?.icon;
                            const val = alt.values[sub.id] ?? 0;
                            return (
                              <span
                                key={sub.id}
                                className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[11px] ${
                                  style?.bg ?? 'bg-slate-50 border-slate-200 text-slate-700'
                                }`}
                                title={`${sub.code} ${sub.name} (${sub.unit})`}
                              >
                                {Icon ? (
                                  <Icon className="h-3 w-3" />
                                ) : (
                                  <span className="text-[10px] font-sans font-semibold">
                                    {sub.name.slice(0, 3)}:
                                  </span>
                                )}
                                {val}
                              </span>
                            );
                          })}
                        </div>
                      </td>
                    ))}

                    <td className="px-3 py-3">
                      {alt.enabled && ranks ? (
                        <div className="flex items-center justify-center gap-1">
                          <RankBadge rank={ranks.ahp} compact />
                          <RankBadge rank={ranks.topsis} compact />
                          <RankBadge rank={ranks.saw} compact />
                        </div>
                      ) : (
                        <div className="text-center text-[11px] text-slate-400">
                          {alt.enabled ? 'Need ≥2 kos' : 'Excluded'}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onInspectOnMap(alt.id)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-[#0F2A4A]"
                        title="View kos & 500m radius on UGM Map"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingKos(alt)}
                        className="ml-0.5 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F2A4A]"
                        title="Edit kos"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          dispatch({ type: 'DELETE_ALTERNATIVE', alternativeId: alt.id })
                        }
                        className="ml-0.5 rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete kos"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={4 + mainLeaves.length + parentGroups.length}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    No kos match your current filter. Try clearing the search or adding a new kos.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Inline C4/C5 Score Reasoning Popover Card */}
        {scoreInspect && inspectedAlt && (
          <div className="mt-3 rounded-xl border border-[#0F2A4A]/25 bg-gradient-to-br from-amber-50/60 via-white to-slate-50 p-4 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[#0F2A4A] px-2 py-0.5 font-mono text-[11px] font-bold text-amber-200">
                    {SCORING_RUBRICS[scoreInspect.criterionId].code}
                  </span>
                  <span className="text-xs font-bold text-[#0F2A4A]">
                    {inspectedAlt.code} · {inspectedAlt.name} —{' '}
                    {scoreInspect.criterionId === 'facilities'
                      ? 'Room & Building Facilities'
                      : 'Security & Environment'}{' '}
                    Score:{' '}
                    <span className="font-mono">
                      {(inspectedAlt.values[scoreInspect.criterionId] ?? 0).toFixed(1)} / 10
                    </span>
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-800 leading-relaxed">
                  {inspectedAlt.scoreNotes?.[scoreInspect.criterionId] ||
                    'No custom reasoning note provided yet. Click Edit on this kos to document the verbal & quantitative breakdown.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setScoreInspect(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                aria-label="Close score reasoning"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Walking Radius Legend */}
        {parentGroups.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
            <span className="font-semibold text-slate-700">Walking-Radius Legend:</span>
            {parentGroups.flatMap((p) => p.subCriteria ?? []).map((sub) => {
              const style = SUB_BADGE_STYLE[sub.id];
              const Icon = style?.icon;
              return (
                <span key={sub.id} className="inline-flex items-center gap-1">
                  {Icon && <Icon className="h-3 w-3" />}
                  {sub.code} {sub.name}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {showAddModal && (
        <KosFormModal
          nextId={nextIdentity.id}
          nextCode={nextIdentity.code}
          leafCriteria={derived.leafCriteria}
          onSave={(alt) => {
            dispatch({ type: 'ADD_ALTERNATIVE', alternative: alt });
            setShowAddModal(false);
          }}
          onClose={() => setShowAddModal(false)}
        />
      )}

      {editingKos && (
        <KosFormModal
          initial={editingKos}
          nextId={nextIdentity.id}
          nextCode={nextIdentity.code}
          leafCriteria={derived.leafCriteria}
          onSave={(alt) => {
            dispatch({ type: 'UPDATE_ALTERNATIVE', alternative: alt });
            setEditingKos(null);
          }}
          onClose={() => setEditingKos(null)}
        />
      )}

      {showCriteriaModal && (
        <CriteriaManagerModal onClose={() => setShowCriteriaModal(false)} />
      )}
    </div>
  );
}
