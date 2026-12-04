import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Bus,
  Cross,
  Crosshair,
  Landmark,
  MapPin,
  Maximize2,
  ShieldCheck,
  Utensils,
  Wrench,
} from 'lucide-react';
import { useDss } from '../../store/useDssStore';
import type { FacilityCategory } from '../../types/dss';
import {
  UGM_CAMPUS_CENTER,
  WALKING_RADIUS_METERS,
  generateNearbyPoisForKos,
  getKosCoordinates,
  haversineDistanceKm,
} from '../../data/ugmMapData';
import { RankBadge } from '../shared/RankBadge';

const CATEGORY_META: Record<
  FacilityCategory,
  { label: string; color: string; pillClass: string; icon: typeof Bus }
> = {
  busStops: {
    label: 'Bus Stops',
    color: '#0284c7',
    pillClass: 'border-sky-300 bg-sky-50 text-sky-900',
    icon: Bus,
  },
  healthFacilities: {
    label: 'Health Facilities',
    color: '#e11d48',
    pillClass: 'border-rose-300 bg-rose-50 text-rose-900',
    icon: Cross,
  },
  masjidNearby: {
    label: 'Masjid',
    color: '#059669',
    pillClass: 'border-emerald-300 bg-emerald-50 text-emerald-900',
    icon: Landmark,
  },
  warungNearby: {
    label: 'Warung & Food',
    color: '#d97706',
    pillClass: 'border-amber-300 bg-amber-50 text-amber-900',
    icon: Utensils,
  },
};

const ALL_CATEGORIES: FacilityCategory[] = [
  'busStops',
  'healthFacilities',
  'masjidNearby',
  'warungNearby',
];

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

interface UgmMapViewProps {
  initialSelectedKosId?: string | null;
}

export function UgmMapView({ initialSelectedKosId }: UgmMapViewProps) {
  const { state, derived } = useDss();

  const defaultSelectedId =
    initialSelectedKosId ??
    derived.comparison?.consensusWinnerId ??
    derived.comparison?.topPicks.topsis ??
    state.alternatives[0]?.id ??
    null;

  const [selectedKosId, setSelectedKosId] = useState<string | null>(defaultSelectedId);
  const [visibleCategories, setVisibleCategories] = useState<Record<FacilityCategory, boolean>>({
    busStops: true,
    healthFacilities: true,
    masjidNearby: true,
    warungNearby: true,
  });

  useEffect(() => {
    if (initialSelectedKosId && state.alternatives.some((a) => a.id === initialSelectedKosId)) {
      setSelectedKosId(initialSelectedKosId);
    }
  }, [initialSelectedKosId, state.alternatives]);

  useEffect(() => {
    if (selectedKosId && !state.alternatives.some((a) => a.id === selectedKosId)) {
      setSelectedKosId(state.alternatives[0]?.id ?? null);
    }
  }, [selectedKosId, state.alternatives]);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const kosLayerRef = useRef<L.LayerGroup | null>(null);
  const overlayLayerRef = useRef<L.LayerGroup | null>(null);

  const selectedKos = useMemo(
    () => state.alternatives.find((a) => a.id === selectedKosId) ?? null,
    [state.alternatives, selectedKosId]
  );

  const selectedPois = useMemo(
    () => (selectedKos ? generateNearbyPoisForKos(selectedKos) : []),
    [selectedKos]
  );

  const rankById = useMemo(() => {
    const map: Record<string, { ahp: number; topsis: number; saw: number }> = {};
    if (derived.comparison) {
      for (const r of derived.comparison.rows) {
        map[r.alternativeId] = { ahp: r.ahpRank, topsis: r.topsisRank, saw: r.sawRank };
      }
    }
    return map;
  }, [derived.comparison]);

  const topWinnerId =
    derived.comparison?.consensusWinnerId ?? derived.comparison?.topPicks.topsis ?? null;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [UGM_CAMPUS_CENTER.lat, UGM_CAMPUS_CENTER.lng],
      zoom: 14,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    // UGM Bulaksumur Campus anchor
    const ugmIcon = L.divIcon({
      className: 'ugm-campus-marker',
      html: `<div style="display:flex;align-items:center;gap:4px;background:#0F2A4A;color:#FDE68A;border:2px solid #C99700;border-radius:9999px;padding:3px 9px;font-weight:800;font-size:11px;box-shadow:0 3px 10px rgba(15,42,74,0.45);white-space:nowrap;">🎓 UGM</div>`,
      iconSize: [74, 26],
      iconAnchor: [37, 13],
    });
    L.marker([UGM_CAMPUS_CENTER.lat, UGM_CAMPUS_CENTER.lng], {
      icon: ugmIcon,
      zIndexOffset: 500,
    })
      .bindPopup(
        `<strong>Universitas Gadjah Mada (Bulaksumur)</strong><br/><span style="font-size:11px;color:#475569;">Balairung Central Campus Reference Point</span>`
      )
      .addTo(map);

    kosLayerRef.current = L.layerGroup().addTo(map);
    overlayLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      kosLayerRef.current = null;
      overlayLayerRef.current = null;
    };
  }, []);

  // Render all kos pins
  useEffect(() => {
    const layer = kosLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    for (const alt of state.alternatives) {
      const coord = getKosCoordinates(alt);
      const isSelected = alt.id === selectedKosId;
      const isWinner = alt.id === topWinnerId;

      const bg = isSelected
        ? '#C99700'
        : isWinner
          ? '#0F2A4A'
          : alt.enabled
            ? '#ffffff'
            : '#e2e8f0';
      const fg = isSelected ? '#0F2A4A' : isWinner ? '#ffffff' : alt.enabled ? '#0F2A4A' : '#64748b';
      const border = isSelected ? '#0F2A4A' : isWinner ? '#C99700' : '#0F2A4A';
      const scale = isSelected ? 'transform:scale(1.16);' : '';

      const icon = L.divIcon({
        className: 'kos-pin-marker',
        html: `<div style="display:flex;align-items:center;justify-content:center;gap:3px;background:${bg};color:${fg};border:2px solid ${border};border-radius:9999px;padding:2px 8px;font-family:ui-monospace,monospace;font-weight:800;font-size:11px;box-shadow:0 2px 8px rgba(15,23,42,0.3);${scale}white-space:nowrap;">${isWinner ? '★ ' : ''}${escapeHtml(alt.code)}</div>`,
        iconSize: [52, 24],
        iconAnchor: [26, 12],
      });

      const marker = L.marker([coord.lat, coord.lng], {
        icon,
        zIndexOffset: isSelected ? 900 : isWinner ? 400 : 200,
      });

      marker.bindTooltip(
        `${escapeHtml(alt.code)} · ${escapeHtml(alt.name)} (${escapeHtml(alt.area)})`,
        { direction: 'top', offset: [0, -10] }
      );
      marker.on('click', () => setSelectedKosId(alt.id));
      marker.addTo(layer);
    }
  }, [state.alternatives, selectedKosId, topWinnerId]);

  // Render 500m radius circle, UGM distance line, and nearby public facility dots for selected kos
  useEffect(() => {
    const overlay = overlayLayerRef.current;
    const map = mapRef.current;
    if (!overlay || !map) return;
    overlay.clearLayers();

    if (!selectedKos) return;
    const origin = getKosCoordinates(selectedKos);

    // 1. 500m Walking-Radius Circle
    L.circle([origin.lat, origin.lng], {
      radius: WALKING_RADIUS_METERS,
      color: '#0F2A4A',
      weight: 2,
      dashArray: '6 6',
      fillColor: '#38bdf8',
      fillOpacity: 0.12,
    })
      .bindTooltip(`500m Walking Radius — ${escapeHtml(selectedKos.name)}`, {
        sticky: true,
      })
      .addTo(overlay);

    // 2. Dashed Commute Line to UGM Bulaksumur
    const recordedDist = selectedKos.values.distanceToUgm;
    const straightKm = haversineDistanceKm(origin, UGM_CAMPUS_CENTER);
    const distLabel =
      typeof recordedDist === 'number'
        ? `${recordedDist.toFixed(2)} km to UGM`
        : `${straightKm.toFixed(2)} km to UGM`;

    L.polyline(
      [
        [origin.lat, origin.lng],
        [UGM_CAMPUS_CENTER.lat, UGM_CAMPUS_CENTER.lng],
      ],
      {
        color: '#C99700',
        weight: 2.5,
        dashArray: '5 6',
        opacity: 0.9,
      }
    )
      .bindTooltip(distLabel, { permanent: true, direction: 'center', className: 'text-xs' })
      .addTo(overlay);

    // 3. Nearby Public Facilities Dots inside 500m radius
    for (const poi of selectedPois) {
      if (!visibleCategories[poi.category]) continue;
      const meta = CATEGORY_META[poi.category];
      L.circleMarker([poi.lat, poi.lng], {
        radius: poi.isRealLandmark ? 7 : 5.5,
        fillColor: meta.color,
        color: '#ffffff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.95,
      })
        .bindPopup(
          `<div style="font-size:12px;"><strong>${escapeHtml(poi.name)}</strong><br/><span style="color:${meta.color};font-weight:600;">${meta.label}</span> · ~${poi.distanceMeters}m walk from ${escapeHtml(selectedKos.code)}</div>`
        )
        .bindTooltip(`${escapeHtml(poi.name)} (~${poi.distanceMeters}m)`, {
          direction: 'top',
        })
        .addTo(overlay);
    }
  }, [selectedKos, selectedPois, visibleCategories]);

  const handleFocusRadius = () => {
    const map = mapRef.current;
    if (!map || !selectedKos) return;
    const coord = getKosCoordinates(selectedKos);
    map.flyTo([coord.lat, coord.lng], 15, { duration: 0.6 });
  };

  const handleFitAll = () => {
    const map = mapRef.current;
    if (!map) return;
    const pts: [number, number][] = [
      [UGM_CAMPUS_CENTER.lat, UGM_CAMPUS_CENTER.lng],
      ...state.alternatives.map((a) => {
        const c = getKosCoordinates(a);
        return [c.lat, c.lng] as [number, number];
      }),
    ];
    map.fitBounds(L.latLngBounds(pts), { padding: [36, 36] });
  };

  const selectedRanks = selectedKos ? rankById[selectedKos.id] : undefined;

  return (
    <div className="space-y-5">
      {/* Header & Filter Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#0F2A4A]">
              UGM Campus &amp; Kos Spatial Explorer (500m Walking-Radius Map)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Click any kos pin to reveal its <strong>500m walking-radius circle</strong>, commute
              line to UGM Bulaksumur, and color-coded dots for nearby Bus Stops, Health Facilities,
              Masjid, and Warung.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleFocusRadius}
              disabled={!selectedKos}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2A4A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#173a63] disabled:opacity-40"
            >
              <Crosshair className="h-3.5 w-3.5" />
              Focus 500m Radius
            </button>
            <button
              type="button"
              onClick={handleFitAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Fit All Kos
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-500">500m Facility Dots:</span>
          {ALL_CATEGORIES.map((cat) => {
            const meta = CATEGORY_META[cat];
            const Icon = meta.icon;
            const active = visibleCategories[cat];
            const count = selectedKos ? Math.round(selectedKos.values[cat] ?? 0) : 0;
            return (
              <button
                key={cat}
                type="button"
                onClick={() =>
                  setVisibleCategories((prev) => ({ ...prev, [cat]: !prev[cat] }))
                }
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  active ? meta.pillClass : 'border-slate-200 bg-slate-100 text-slate-400 line-through'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: active ? meta.color : '#94a3b8' }}
                />
                <Icon className="h-3 w-3" />
                <span>{meta.label}</span>
                {selectedKos && <span className="font-mono">({count})</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Map + Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
          <div
            ref={mapContainerRef}
            className="h-[460px] sm:h-[520px] w-full rounded-xl overflow-hidden z-0"
          />
          {/* Quick Kos Selector Strip */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 px-1 pb-1">
            {state.alternatives.map((alt) => {
              const active = alt.id === selectedKosId;
              return (
                <button
                  key={alt.id}
                  type="button"
                  onClick={() => {
                    setSelectedKosId(alt.id);
                    const c = getKosCoordinates(alt);
                    mapRef.current?.flyTo([c.lat, c.lng], 15, { duration: 0.55 });
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    active
                      ? 'border-[#0F2A4A] bg-[#0F2A4A] text-amber-200'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span className="font-mono mr-1">{alt.code}</span>
                  {alt.area}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Detail Sidebar */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          {selectedKos ? (
            <>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[#0F2A4A] px-2 py-0.5 font-mono text-xs font-bold text-amber-200">
                    {selectedKos.code}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                    {selectedKos.genderType}
                  </span>
                </div>
                <h3 className="mt-2 text-base font-bold text-[#0F2A4A]">{selectedKos.name}</h3>
                <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-[#C99700]" />
                  <span>{selectedKos.area}</span>
                  <span>·</span>
                  <span className="font-mono">
                    {typeof selectedKos.values.distanceToUgm === 'number'
                      ? `${selectedKos.values.distanceToUgm.toFixed(2)} km to UGM`
                      : ''}
                  </span>
                </div>
                {selectedKos.notes && (
                  <p className="mt-1.5 text-xs text-slate-600">{selectedKos.notes}</p>
                )}
              </div>

              {/* Method Ranks */}
              {selectedRanks && (
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-center">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-500">AHP</div>
                    <div className="mt-1">
                      <RankBadge rank={selectedRanks.ahp} compact />
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-500">TOPSIS</div>
                    <div className="mt-1">
                      <RankBadge rank={selectedRanks.topsis} compact />
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-500">SAW</div>
                    <div className="mt-1">
                      <RankBadge rank={selectedRanks.saw} compact />
                    </div>
                  </div>
                </div>
              )}

              {/* Quick Stats */}
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl border border-slate-200 px-3 py-2">
                  <div className="text-[10px] uppercase text-slate-500">Monthly Rent</div>
                  <div className="font-mono font-bold text-[#0F2A4A]">
                    {typeof selectedKos.values.monthlyRent === 'number'
                      ? `Rp ${Math.round(selectedKos.values.monthlyRent).toLocaleString('id-ID')}`
                      : '—'}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 px-3 py-2">
                  <div className="text-[10px] uppercase text-slate-500">Room Size</div>
                  <div className="font-mono font-bold text-[#0F2A4A]">
                    {typeof selectedKos.values.roomSize === 'number'
                      ? `${selectedKos.values.roomSize} m²`
                      : '—'}
                  </div>
                </div>
              </div>

              {/* C4 & C5 Verbal + Quantitative Reasoning */}
              <div className="space-y-2.5 border-t border-slate-200 pt-3">
                <div className="rounded-xl border border-sky-200/80 bg-sky-50/50 p-3">
                  <div className="flex items-center justify-between text-xs font-bold text-[#0F2A4A]">
                    <span className="inline-flex items-center gap-1.5">
                      <Wrench className="h-3.5 w-3.5 text-sky-700" /> C4 Facilities
                    </span>
                    <span className="font-mono">
                      {(selectedKos.values.facilities ?? 0).toFixed(1)} / 10
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-700 leading-relaxed">
                    {selectedKos.scoreNotes?.facilities ??
                      'No reasoning note recorded — edit this kos to add C4 breakdown.'}
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3">
                  <div className="flex items-center justify-between text-xs font-bold text-[#0F2A4A]">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" /> C5 Security &amp;
                      Env.
                    </span>
                    <span className="font-mono">
                      {(selectedKos.values.security ?? 0).toFixed(1)} / 10
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-700 leading-relaxed">
                    {selectedKos.scoreNotes?.security ??
                      'No reasoning note recorded — edit this kos to add C5 breakdown.'}
                  </p>
                </div>
              </div>

              {/* Notable Landmarks inside 500m */}
              <div className="border-t border-slate-200 pt-3">
                <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-2">
                  Inside 500m Radius ({selectedPois.length} total points)
                </div>
                <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                  {selectedPois
                    .filter((p) => visibleCategories[p.category])
                    .slice(0, 14)
                    .map((poi) => {
                      const meta = CATEGORY_META[poi.category];
                      return (
                        <div
                          key={poi.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/80 px-2.5 py-1.5 text-[11px]"
                        >
                          <span className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="h-2 w-2 rounded-full shrink-0"
                              style={{ backgroundColor: meta.color }}
                            />
                            <span className="truncate font-medium text-slate-800">{poi.name}</span>
                          </span>
                          <span className="font-mono text-[10px] text-slate-500 shrink-0">
                            {poi.distanceMeters}m
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>
            </>
          ) : (
            <div className="text-xs text-slate-500 text-center py-6">
              Select a kos marker on the map to inspect its 500m public facilities radius.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
