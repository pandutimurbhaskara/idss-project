import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useDss } from '../../store/useDssStore';
import type { CriterionType } from '../../types/dss';

interface CriteriaManagerModalProps {
  onClose: () => void;
}

export function CriteriaManagerModal({ onClose }: CriteriaManagerModalProps) {
  const { state, dispatch } = useDss();

  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<CriterionType>('benefit');
  const [newUnit, setNewUnit] = useState('1–10');
  const [newDefaultVal, setNewDefaultVal] = useState('7');

  const [newSubName, setNewSubName] = useState('');
  const [newSubDefault, setNewSubDefault] = useState('2');

  const publicParent = state.criteria.find((c) => c.subCriteria && c.subCriteria.length > 0);

  const handleAddCriterion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || state.criteria.length >= 10) return;
    const defNum = Number(newDefaultVal);
    if (!Number.isFinite(defNum) || (newType === 'cost' && defNum <= 0) || (newType === 'benefit' && defNum < 0)) {
      return;
    }
    const slug = newName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    const id = `${slug || 'crit'}_${Date.now().toString(36).slice(-4)}`;
    const code = `C${state.criteria.length + 1}`;
    dispatch({
      type: 'ADD_CRITERION',
      criterion: {
        id,
        code,
        name: newName.trim(),
        type: newType,
        unit: newUnit.trim() || 'score',
      },
      defaultValue: defNum,
    });
    setNewName('');
  };

  const handleAddSub = (e: React.FormEvent) => {
    e.preventDefault();
    if (!publicParent || !publicParent.subCriteria || !newSubName.trim()) return;
    if (publicParent.subCriteria.length >= 8) return;
    const defNum = Math.max(0, Number(newSubDefault) || 0);
    const slug = newSubName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    const id = `${slug || 'sub'}_${Date.now().toString(36).slice(-4)}`;
    const code = `${publicParent.code}.${publicParent.subCriteria.length + 1}`;
    dispatch({
      type: 'ADD_SUB_CRITERION',
      parentId: publicParent.id,
      subCriterion: {
        id,
        code,
        name: newSubName.trim(),
        type: 'benefit',
        unit: 'count (500m)',
      },
      defaultValue: defNum,
    });
    setNewSubName('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl border border-slate-200">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-[#0F2A4A]">Manage Criteria Hierarchy</h2>
            <p className="text-xs text-slate-500">
              Level-1 criteria (2–10 allowed) and walking-radius sub-criteria under {publicParent?.code ?? 'C6'} (2–8 allowed).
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

        <div className="p-6 space-y-6">
          {/* Level 1 */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#0F2A4A] mb-3">
              Level-1 Main Criteria ({state.criteria.length}/10)
            </h3>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {state.criteria.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-xs font-bold text-[#0F2A4A]">{c.code}</span>
                    <input
                      type="text"
                      value={c.name}
                      onChange={(e) =>
                        dispatch({
                          type: 'UPDATE_CRITERION',
                          criterionId: c.id,
                          patch: { name: e.target.value },
                        })
                      }
                      className="rounded border border-transparent hover:border-slate-200 focus:border-[#0F2A4A] px-1.5 py-0.5 text-sm font-medium text-slate-800 focus:outline-none"
                    />
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        c.type === 'cost'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      {c.type}
                    </span>
                    <span className="text-xs text-slate-400">{c.unit}</span>
                  </div>

                  <button
                    type="button"
                    disabled={state.criteria.length <= 2}
                    onClick={() => dispatch({ type: 'DELETE_CRITERION', criterionId: c.id })}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 disabled:cursor-not-allowed"
                    title="Delete criterion"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            {state.criteria.length < 10 && (
              <form
                onSubmit={handleAddCriterion}
                className="mt-3 grid grid-cols-1 sm:grid-cols-12 gap-2 rounded-xl bg-slate-50 p-3 border border-slate-200"
              >
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="New criterion (e.g., Wi-Fi Speed)"
                  className="sm:col-span-4 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#0F2A4A] focus:outline-none"
                />
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as CriterionType)}
                  className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                >
                  <option value="benefit">Benefit</option>
                  <option value="cost">Cost</option>
                </select>
                <input
                  type="text"
                  value={newUnit}
                  onChange={(e) => setNewUnit(e.target.value)}
                  placeholder="Unit"
                  className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  type="number"
                  step="any"
                  value={newDefaultVal}
                  onChange={(e) => setNewDefaultVal(e.target.value)}
                  placeholder="Default"
                  title="Default value assigned to existing kos"
                  className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-[#0F2A4A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#173a63]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </form>
            )}
          </div>

          {/* Level 2 Sub-Criteria */}
          {publicParent && publicParent.subCriteria && (
            <div className="border-t border-slate-200 pt-5">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#0F2A4A] mb-3">
                Level-2 Sub-Criteria under {publicParent.code} ({publicParent.name}) —{' '}
                {publicParent.subCriteria.length}/8
              </h3>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {publicParent.subCriteria.map((s) => (
                  <div key={s.id} className="flex items-center justify-between px-3.5 py-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-[#0F2A4A]">{s.code}</span>
                      <span className="text-sm font-medium text-slate-800">{s.name}</span>
                      <span className="text-xs text-slate-400">{s.unit}</span>
                    </div>
                    <button
                      type="button"
                      disabled={publicParent.subCriteria!.length <= 2}
                      onClick={() =>
                        dispatch({
                          type: 'DELETE_SUB_CRITERION',
                          parentId: publicParent.id,
                          subCriterionId: s.id,
                        })
                      }
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                      title="Delete sub-criterion"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              {publicParent.subCriteria.length < 8 && (
                <form
                  onSubmit={handleAddSub}
                  className="mt-3 grid grid-cols-1 sm:grid-cols-12 gap-2 rounded-xl bg-slate-50 p-3 border border-slate-200"
                >
                  <input
                    type="text"
                    value={newSubName}
                    onChange={(e) => setNewSubName(e.target.value)}
                    placeholder="Add 500m amenity (e.g., Laundry, ATM, Minimarket)"
                    className="sm:col-span-7 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#0F2A4A] focus:outline-none"
                  />
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={newSubDefault}
                    onChange={(e) => setNewSubDefault(e.target.value)}
                    placeholder="Default count"
                    className="sm:col-span-3 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-[#0F2A4A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#173a63]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
