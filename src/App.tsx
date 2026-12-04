import { useState } from 'react';
import type { TabId } from './types/dss';
import { DssProvider } from './store/useDssStore';
import { AppShell } from './components/layout/AppShell';
import { KosCatalogView } from './components/catalog/KosCatalogView';
import { AhpView } from './components/ahp/AhpView';
import { TopsisView } from './components/topsis/TopsisView';
import { SawView } from './components/saw/SawView';

function Workspace() {
  const [activeTab, setActiveTab] = useState<TabId>('catalog');

  return (
    <AppShell activeTab={activeTab} onSelectTab={setActiveTab}>
      {activeTab === 'catalog' && (
        <KosCatalogView onNavigateToComparison={() => setActiveTab('comparison')} />
      )}
      {activeTab === 'ahp' && <AhpView />}
      {activeTab === 'topsis' && <TopsisView onJumpToAhp={() => setActiveTab('ahp')} />}
      {activeTab === 'saw' && <SawView onJumpToAhp={() => setActiveTab('ahp')} />}
      {activeTab === 'comparison' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          Comparison &amp; What-If Lab loading next...
        </div>
      )}
    </AppShell>
  );
}

export default function App() {
  return (
    <DssProvider>
      <Workspace />
    </DssProvider>
  );
}
