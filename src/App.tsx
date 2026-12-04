import { useState } from 'react';
import type { TabId } from './types/dss';
import { DssProvider } from './store/useDssStore';
import { AppShell } from './components/layout/AppShell';
import { KosCatalogView } from './components/catalog/KosCatalogView';
import { AhpView } from './components/ahp/AhpView';

function Workspace() {
  const [activeTab, setActiveTab] = useState<TabId>('catalog');

  return (
    <AppShell activeTab={activeTab} onSelectTab={setActiveTab}>
      {activeTab === 'catalog' && (
        <KosCatalogView onNavigateToComparison={() => setActiveTab('comparison')} />
      )}
      {activeTab === 'ahp' && <AhpView />}
      {activeTab !== 'catalog' && activeTab !== 'ahp' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          Active workspace tab: <span className="font-mono font-semibold">{activeTab}</span>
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
