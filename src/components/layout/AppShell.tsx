import type { ReactNode } from 'react';
import {
  BarChart3,
  Building2,
  Calculator,
  Compass,
  Scale,
  GraduationCap,
  Map as MapIcon,
} from 'lucide-react';
import type { TabId } from '../../types/dss';
import { TopStatusBar } from './TopStatusBar';

interface NavItem {
  id: TabId;
  step: string;
  label: string;
  subtitle: string;
  icon: typeof Building2;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'catalog',
    step: '01',
    label: 'Kos & Criteria',
    subtitle: 'UGM dataset & rubrics',
    icon: Building2,
  },
  {
    id: 'map',
    step: '02',
    label: 'UGM Map',
    subtitle: 'Locations & 500m POIs',
    icon: MapIcon,
  },
  {
    id: 'ahp',
    step: '03',
    label: 'AHP Weighting',
    subtitle: 'Pairwise, CRH₂ & Rank',
    icon: Scale,
  },
  {
    id: 'topsis',
    step: '04',
    label: 'TOPSIS Analysis',
    subtitle: 'Ideal distance (5 steps)',
    icon: Compass,
  },
  {
    id: 'saw',
    step: '05',
    label: 'SAW Analysis',
    subtitle: 'Linear weighted sum',
    icon: Calculator,
  },
  {
    id: 'comparison',
    step: '06',
    label: 'Compare & What-If',
    subtitle: 'Charts, ρ & sensitivity',
    icon: BarChart3,
  },
];

interface AppShellProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  children: ReactNode;
}

export function AppShell({ activeTab, onSelectTab, children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0F2A4A] text-white border-r border-slate-800">
        <div className="px-5 py-5 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C99700] text-[#0F2A4A] shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white">UGM Kos IDSS</h1>
              <p className="text-[11px] text-slate-300">AHP · TOPSIS · SAW Studio</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                  active
                    ? 'bg-white text-[#0F2A4A] shadow-sm'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    active ? 'bg-[#0F2A4A] text-[#C99700]' : 'bg-white/10 text-slate-200'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`font-mono text-[10px] font-semibold ${
                        active ? 'text-[#C99700]' : 'text-slate-400'
                      }`}
                    >
                      {item.step}
                    </span>
                    <span className="truncate text-xs font-semibold">{item.label}</span>
                  </div>
                  <p
                    className={`truncate text-[11px] ${
                      active ? 'text-slate-500' : 'text-slate-400'
                    }`}
                  >
                    {item.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="px-5 py-4 border-t border-white/10 text-[11px] text-slate-400">
          <div className="font-semibold text-slate-200">DCSE UGM — IDSS Project</div>
          <div className="mt-0.5">Simple DSS · Offline LocalStorage</div>
        </div>
      </aside>

      {/* Mobile Top Nav */}
      <div className="no-print lg:hidden bg-[#0F2A4A] text-white px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-[#C99700]" />
            <span className="text-sm font-bold">UGM Kos IDSS</span>
          </div>
          <span className="text-[11px] text-slate-300">AHP · TOPSIS · SAW</span>
        </div>
        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active ? 'bg-white text-[#0F2A4A]' : 'bg-white/10 text-slate-200'
                }`}
              >
                {item.step}. {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:pl-64 print:pl-0 min-w-0">
        <TopStatusBar onJumpToAhp={() => onSelectTab('ahp')} />
        <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
