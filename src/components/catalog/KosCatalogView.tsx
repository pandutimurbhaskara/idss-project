import { useMemo, useState } from 'react';
import {
  Bus,
  Cross,
  Edit3,
  Landmark,
  MapPin,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Trophy,
  Utensils,
} from 'lucide-react';
import { useDss } from '../../store/useDssStore';
import type { GenderType, KosAlternative } from '../../types/dss';
import { RankBadge } from '../shared/RankBadge';
import { KosFormModal } from './KosFormModal';
import { CriteriaManagerModal } from './CriteriaManagerModal';

function formatIdr(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}

export function KosCatalogView({ onNavigateToComparison }: { onNavigateToComparison: () => void }) {
  const { state, dispatch, derived } = useDss();
  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState('ALL');
  const [genderFilter, setGenderFilter] = useState<'ALL' | GenderType>('ALL');
  const [editingKos, setEditingKos] = useState<KosAlternative | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCriteriaModal, setShowCriteriaModal] = useState(false);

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

  const nextCode = useMemo(() => {
    const nums = state.alternatives
      .map((a) => Number(a.code.replace(/^A/i, '')))
      .filter((n) => Number.isFinite(n));
    const maxNum = nums.length > 0 ? Math.max(...nums) : 0;
    return `A${maxNum + 1}`;
  }, [state.alternatives]);

  const standardIds = new Set([
    'monthlyRent',
    'distanceToUgm',
    'roomSize',
    'facilities',
    'security',
    'busStops',
    'healthFacilities',
    'masjidNearby',
    'warungNearby',
  ]);
  const customLeaves = derived.leafCriteria.filter((l) => !standardIds.has(l.id));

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
            Includes 500m walking-radius Bus Stops, Health, Masjid &amp; Warung counts.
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

        {/* Kos Table */}
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#0F2A4A] text-white">
                <th className="px-3 py-2.5 text-center w-10">Use</th>
                <th className="px-3 py-2.5">Kos Alternative</th>
                <th className="px-3 py-2.5 text-right whitespace-nowrap">Rent (Cost)</th>
                <th className="px-3 py-2.5 text-right whitespace-nowrap">UGM Dist</th>
                <th className="px-3 py-2.5 text-right whitespace-nowrap">Room</th>
                <th className="px-3 py-2.5 text-right whitespace-nowrap">Fac / Sec</th>
                <th className="px-3 py-2.5 whitespace-nowrap">Public Facilities (500m)</th>
                {customLeaves.map((cl) => (
                  <th key={cl.id} className="px-3 py-2.5 text-right whitespace-nowrap">
                    {cl.code} {cl.name}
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
                    <td className="px-3 py-3 min-w-[210px]">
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
                    <td className="px-3 py-3 text-right font-mono font-medium text-slate-800 whitespace-nowrap tabular-nums">
                      {alt.values.monthlyRent !== undefined
                        ? formatIdr(alt.values.monthlyRent)
                        : '—'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-slate-700 whitespace-nowrap tabular-nums">
                      {alt.values.distanceToUgm !== undefined
                        ? `${alt.values.distanceToUgm.toFixed(2)} km`
                        : '—'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-slate-700 whitespace-nowrap tabular-nums">
                      {alt.values.roomSize !== undefined ? `${alt.values.roomSize} m²` : '—'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-slate-700 whitespace-nowrap tabular-nums">
                      {alt.values.facilities !== undefined && alt.values.security !== undefined
                        ? `${alt.values.facilities.toFixed(1)} / ${alt.values.security.toFixed(1)}`
                        : '—'}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="inline-flex items-center gap-1 rounded-md bg-sky-50 border border-sky-200/80 px-1.5 py-0.5 font-mono text-[11px] text-sky-800"
                          title="Bus stops within 500m"
                        >
                          <Bus className="h-3 w-3" />
                          {alt.values.busStops ?? 0}
                        </span>
                        <span
                          className="inline-flex items-center gap-1 rounded-md bg-rose-50 border border-rose-200/80 px-1.5 py-0.5 font-mono text-[11px] text-rose-800"
                          title="Health facilities within 500m"
                        >
                          <Cross className="h-3 w-3" />
                          {alt.values.healthFacilities ?? 0}
                        </span>
                        <span
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200/80 px-1.5 py-0.5 font-mono text-[11px] text-emerald-800"
                          title="Masjid nearby within 500m"
                        >
                          <Landmark className="h-3 w-3" />
                          {alt.values.masjidNearby ?? 0}
                        </span>
                        <span
                          className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200/80 px-1.5 py-0.5 font-mono text-[11px] text-amber-800"
                          title="Restaurants & warung within 500m"
                        >
                          <Utensils className="h-3 w-3" />
                          {alt.values.warungNearby ?? 0}
                        </span>
                      </div>
                    </td>
                    {customLeaves.map((cl) => (
                      <td
                        key={cl.id}
                        className="px-3 py-3 text-right font-mono text-slate-700 tabular-nums"
                      >
                        {alt.values[cl.id] ?? 0}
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
                        <div className="text-center text-[11px] text-slate-400">Excluded</div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setEditingKos(alt)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F2A4A]"
                        title="Edit kos"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          dispatch({ type: 'DELETE_ALTERNATIVE', alternativeId: alt.id })
                        }
                        className="ml-1 rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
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
                  <td colSpan={10 + customLeaves.length} className="px-4 py-8 text-center text-slate-500">
                    No kos match your current filter. Try clearing the search or adding a new kos.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Walking Radius Legend */}
        <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
          <span className="font-semibold text-slate-700">500m Walking-Radius Legend:</span>
          <span className="inline-flex items-center gap-1">
            <Bus className="h-3 w-3 text-sky-600" /> Bus Stops (Trans Jogja)
          </span>
          <span className="inline-flex items-center gap-1">
            <Cross className="h-3 w-3 text-rose-600" /> Health Facilities (Clinics/GMC/Sardjito)
          </span>
          <span className="inline-flex items-center gap-1">
            <Landmark className="h-3 w-3 text-emerald-600" /> Masjid / Musholla
          </span>
          <span className="inline-flex items-center gap-1">
            <Utensils className="h-3 w-3 text-amber-600" /> Restaurants &amp; Warung
          </span>
        </div>
      </div>

      {showAddModal && (
        <KosFormModal
          nextCode={nextCode}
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
          nextCode={nextCode}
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
