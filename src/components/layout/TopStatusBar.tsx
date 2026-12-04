import { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { useDss } from '../../store/useDssStore';
import { AHP_PRESETS } from '../../data/ahpPresets';

export function TopStatusBar({ onJumpToAhp }: { onJumpToAhp: () => void }) {
  const { state, dispatch, derived, exportJson, importJson } = useDss();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const crh2 = derived.ahp.hierarchy.crh2;
  const isConsistent = derived.ahp.hierarchy.isHierarchyConsistent;

  const handleExport = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ugm-kos-idss-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setToast({ type: 'ok', text: 'Exported DSS configuration JSON.' });
    window.setTimeout(() => setToast(null), 3000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const errors = importJson(text);
      if (errors.length > 0) {
        setToast({ type: 'err', text: errors[0] });
      } else {
        setToast({ type: 'ok', text: `Imported "${file.name}" successfully.` });
        window.setTimeout(() => setToast(null), 3500);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleReset = () => {
    dispatch({ type: 'RESET_DEFAULT' });
    setToast({ type: 'ok', text: 'Reset to default UGM kos dataset & Balanced preset.' });
    window.setTimeout(() => setToast(null), 3000);
  };

  return (
    <header className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur px-4 py-2.5 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onJumpToAhp}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
              isConsistent
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
            }`}
            title="Click to inspect AHP Consistency Ratio"
          >
            {isConsistent ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
            )}
            <span className="font-mono tabular-nums">
              CRH₂ = {crh2.toFixed(4)}
            </span>
            <span className="hidden sm:inline">
              {isConsistent ? 'Consistent' : 'Review AHP'}
            </span>
          </button>

          <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 tabular-nums">
            {derived.enabledAlternatives.length} / {state.alternatives.length} Active Kos
          </span>

          <span className="hidden md:inline-flex rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 tabular-nums">
            {state.criteria.length} Main · {derived.leafCriteria.length} Leaf Criteria
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 text-xs text-slate-600">
            <span className="hidden sm:inline font-medium">Preset:</span>
            <select
              value={state.activePresetId ?? 'custom'}
              onChange={(e) => {
                if (e.target.value !== 'custom') {
                  dispatch({ type: 'SET_PRESET', presetId: e.target.value });
                }
              }}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-[#0F2A4A] focus:outline-none"
            >
              {AHP_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
              {state.activePresetId === null && <option value="custom">Custom Weights</option>}
            </select>
          </label>

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
            title="Export dataset & AHP weights as JSON"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
            title="Import configuration JSON"
          >
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Import</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
            title="Reset to default UGM kos dataset"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {toast && (
        <div
          className={`mt-2 flex items-center justify-between rounded-lg px-3 py-1.5 text-xs font-medium ${
            toast.type === 'ok'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-3 underline opacity-75 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}
    </header>
  );
}
