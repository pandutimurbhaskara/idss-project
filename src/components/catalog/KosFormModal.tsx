import { useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import type { GenderType, KosAlternative, LeafCriterion } from '../../types/dss';
import { validateAlternativeValues } from '../../engine/validation';

interface KosFormModalProps {
  initial?: KosAlternative | null;
  nextCode: string;
  leafCriteria: LeafCriterion[];
  onSave: (alt: KosAlternative) => void;
  onClose: () => void;
}

const GENDER_OPTIONS: GenderType[] = ['Putra', 'Putri', 'Campur'];

function buildInitialValues(
  initial: KosAlternative | null | undefined,
  leafCriteria: LeafCriterion[]
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const leaf of leafCriteria) {
    const existing = initial?.values[leaf.id];
    if (typeof existing === 'number') {
      map[leaf.id] = String(existing);
    } else if (leaf.id === 'monthlyRent') {
      map[leaf.id] = '1200000';
    } else if (leaf.id === 'distanceToUgm') {
      map[leaf.id] = '1.0';
    } else if (leaf.id === 'roomSize') {
      map[leaf.id] = '12';
    } else if (leaf.max === 10) {
      map[leaf.id] = '7.5';
    } else if (leaf.type === 'cost') {
      map[leaf.id] = '1';
    } else {
      map[leaf.id] = '2';
    }
  }
  return map;
}

export function KosFormModal({
  initial,
  nextCode,
  leafCriteria,
  onSave,
  onClose,
}: KosFormModalProps) {
  const isEdit = Boolean(initial);
  const [name, setName] = useState(initial?.name ?? '');
  const [area, setArea] = useState(initial?.area ?? 'Pogung');
  const [genderType, setGenderType] = useState<GenderType>(initial?.genderType ?? 'Campur');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [rawValues, setRawValues] = useState<Record<string, string>>(() =>
    buildInitialValues(initial, leafCriteria)
  );
  const [errors, setErrors] = useState<string[]>([]);

  const mainLeaves = leafCriteria.filter((l) => !l.parentId);
  const subLeaves = leafCriteria.filter((l) => Boolean(l.parentId));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: string[] = [];
    if (!name.trim()) errs.push('Kos name is required.');
    if (!area.trim()) errs.push('Area / neighborhood is required.');

    const numericValues: Record<string, number> = {};
    for (const leaf of leafCriteria) {
      const parsed = Number(rawValues[leaf.id]);
      numericValues[leaf.id] = parsed;
    }

    errs.push(...validateAlternativeValues(numericValues, leafCriteria));
    if (errs.length > 0) {
      setErrors(errs);
      return;
    }

    const id = initial?.id ?? nextCode;
    onSave({
      id,
      code: initial?.code ?? nextCode,
      name: name.trim(),
      area: area.trim(),
      genderType,
      notes: notes.trim(),
      enabled: initial?.enabled ?? true,
      values: numericValues,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl border border-slate-200">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-[#0F2A4A]">
              {isEdit ? `Edit ${initial!.code} — ${initial!.name}` : `Add New Kos (${nextCode})`}
            </h2>
            <p className="text-xs text-slate-500">
              Cost criteria must be strictly &gt; 0; Benefit criteria allow 0 or higher.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {errors.length > 0 && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertCircle className="h-4 w-4 text-rose-600" />
                Please fix the following validation issues:
              </div>
              <ul className="list-disc pl-5 space-y-0.5">
                {errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block text-xs font-medium text-slate-700">
              Kos Name *
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Kos Pogung Kidul Jaya"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2A4A] focus:outline-none"
              />
            </label>

            <label className="block text-xs font-medium text-slate-700">
              Area Near UGM *
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g., Pogung, Sendowo, Jakal, Sekip"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2A4A] focus:outline-none"
              />
            </label>

            <label className="block text-xs font-medium text-slate-700">
              Type (Putra / Putri / Campur)
              <select
                value={genderType}
                onChange={(e) => setGenderType(e.target.value as GenderType)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2A4A] focus:outline-none"
              >
                {GENDER_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-medium text-slate-700">
              Short Notes
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="AC, Wi-Fi, near FMIPA, etc."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2A4A] focus:outline-none"
              />
            </label>
          </div>

          <div className="border-t border-slate-200 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#0F2A4A] mb-3">
              Main Evaluation Criteria
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {mainLeaves.map((leaf) => (
                <label key={leaf.id} className="block text-xs font-medium text-slate-700">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate">
                      <span className="font-mono text-[#0F2A4A]">{leaf.code}</span> {leaf.name}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                        leaf.type === 'cost'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {leaf.type}
                    </span>
                  </div>
                  <input
                    type="number"
                    step="any"
                    value={rawValues[leaf.id] ?? ''}
                    onChange={(e) =>
                      setRawValues((prev) => ({ ...prev, [leaf.id]: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-sm text-slate-900 focus:border-[#0F2A4A] focus:outline-none"
                  />
                  <span className="mt-0.5 block text-[10px] text-slate-400">{leaf.unit}</span>
                </label>
              ))}
            </div>
          </div>

          {subLeaves.length > 0 && (
            <div className="border-t border-slate-200 pt-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#0F2A4A] mb-1">
                Nearby Public Facilities (~500m Walking Radius)
              </h3>
              <p className="text-[11px] text-slate-500 mb-3">
                Count of nearby bus stops, health facilities, masjid, and warung/restaurants within walking distance.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {subLeaves.map((leaf) => (
                  <label key={leaf.id} className="block text-xs font-medium text-slate-700">
                    <span className="block truncate">
                      <span className="font-mono text-[#0F2A4A]">{leaf.code}</span> {leaf.name}
                    </span>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      value={rawValues[leaf.id] ?? '0'}
                      onChange={(e) =>
                        setRawValues((prev) => ({ ...prev, [leaf.id]: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-sm text-slate-900 focus:border-[#0F2A4A] focus:outline-none"
                    />
                    <span className="mt-0.5 block text-[10px] text-slate-400">{leaf.unit}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0F2A4A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173a63]"
            >
              {isEdit ? 'Save Changes' : 'Add Kos Alternative'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
