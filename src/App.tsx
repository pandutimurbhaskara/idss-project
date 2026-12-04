import { useState } from 'react';
import type { TabId } from './types/dss';
import { DssProvider } from './store/useDssStore';
import { AppShell } from './components/layout/AppShell';
import { KosCatalogView } from './components/catalog/KosCatalogView';
import { UgmMapView } from './components/map/UgmMapView';
import { AhpView } from './components/ahp/AhpView';
import { TopsisView } from './components/topsis/TopsisView';
import { SawView } from './components/saw/SawView';
import { ComparisonView } from './components/comparison/ComparisonView';

function Workspace() {
  const [activeTab, setActiveTab] = useState<TabId>('catalog');
  const [mapFocusKosId, setMapFocusKosId] = useState<string | null>(null);

  return (
    <AppShell activeTab={activeTab} onSelectTab={setActiveTab}>
      {activeTab === 'catalog' && (
        <KosCatalogView
          onNavigateToComparison={() => setActiveTab('comparison')}
          onInspectOnMap={(altId) => {
            setMapFocusKosId(altId);
            setActiveTab('map');
          }}
        />
      )}
      {activeTab === 'map' && <UgmMapView initialSelectedKosId={mapFocusKosId} />}
      {activeTab === 'ahp' && <AhpView />}
      {activeTab === 'topsis' && <TopsisView onJumpToAhp={() => setActiveTab('ahp')} />}
      {activeTab === 'saw' && <SawView onJumpToAhp={() => setActiveTab('ahp')} />}
      {activeTab === 'comparison' && <ComparisonView />}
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
