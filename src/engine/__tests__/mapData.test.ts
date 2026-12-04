import { describe, it, expect } from 'vitest';
import {
  UGM_CAMPUS_CENTER,
  WALKING_RADIUS_METERS,
  haversineDistanceMeters,
  getKosCoordinates,
  generateNearbyPoisForKos,
} from '../../data/ugmMapData';
import { SCORING_RUBRICS } from '../../data/scoringRubrics';
import { DEFAULT_ALTERNATIVES } from '../../data/ugmKosDataset';
import { createDefaultState, loadStateFromStorage } from '../../store/useDssStore';

describe('UGM Map geometry, 500m POI dots, C4/C5 rubrics & hydration', () => {
  it('computes realistic Haversine distances from UGM Bulaksumur to each default kos', () => {
    expect(haversineDistanceMeters(UGM_CAMPUS_CENTER, UGM_CAMPUS_CENTER)).toBe(0);
    for (const alt of DEFAULT_ALTERNATIVES) {
      const coord = getKosCoordinates(alt);
      const distMeters = haversineDistanceMeters(UGM_CAMPUS_CENTER, coord);
      expect(distMeters).toBeGreaterThan(150);
      expect(distMeters).toBeLessThan(3500);
    }
  });

  it('generates exact 1-to-1 POI dot counts matching C6.1–C6.4 strictly inside 500m radius', () => {
    for (const alt of DEFAULT_ALTERNATIVES) {
      const pois = generateNearbyPoisForKos(alt);
      const origin = getKosCoordinates(alt);

      const countByCat = (cat: string) => pois.filter((p) => p.category === cat).length;
      expect(countByCat('busStops')).toBe(alt.values.busStops);
      expect(countByCat('healthFacilities')).toBe(alt.values.healthFacilities);
      expect(countByCat('masjidNearby')).toBe(alt.values.masjidNearby);
      expect(countByCat('warungNearby')).toBe(alt.values.warungNearby);

      for (const poi of pois) {
        const d = haversineDistanceMeters(origin, { lat: poi.lat, lng: poi.lng });
        expect(d).toBeLessThanOrEqual(WALKING_RADIUS_METERS + 1);
        expect(d).toBeGreaterThan(15);
      }
    }

    // Deterministic across repeated calls
    expect(generateNearbyPoisForKos(DEFAULT_ALTERNATIVES[0])).toEqual(
      generateNearbyPoisForKos(DEFAULT_ALTERNATIVES[0])
    );
  });

  it('defines 10-point quantitative rubrics for C4 and C5 and scoreNotes on all 8 default kos', () => {
    expect(SCORING_RUBRICS.facilities.items.reduce((s, i) => s + i.points, 0)).toBeCloseTo(10, 6);
    expect(SCORING_RUBRICS.security.items.reduce((s, i) => s + i.points, 0)).toBeCloseTo(10, 6);
    for (const alt of DEFAULT_ALTERNATIVES) {
      expect(alt.scoreNotes?.facilities?.length).toBeGreaterThan(10);
      expect(alt.scoreNotes?.security?.length).toBeGreaterThan(10);
      expect(alt.coordinates).toBeDefined();
    }
  });

  it('hydrates missing coordinates and scoreNotes when loading legacy localStorage JSON', () => {
    const legacyState = createDefaultState();
    const stripped = {
      ...legacyState,
      alternatives: legacyState.alternatives.map(({ coordinates: _c, scoreNotes: _n, ...rest }) => rest),
    };
    const loaded = loadStateFromStorage(JSON.stringify(stripped));
    expect(loaded.alternatives[0].coordinates).toBeDefined();
    expect(loaded.alternatives[0].scoreNotes?.facilities).toBeTruthy();
    expect(loaded.alternatives[0].scoreNotes?.security).toBeTruthy();
  });
});
