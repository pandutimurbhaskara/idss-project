import type { FacilityCategory, GeoCoordinates, KosAlternative, NearbyPoi } from '../types/dss';

/** Balairung / Bulaksumur Central Campus, Universitas Gadjah Mada */
export const UGM_CAMPUS_CENTER: GeoCoordinates = {
  lat: -7.7707,
  lng: 110.3778,
};

export const WALKING_RADIUS_METERS = 500;

export const UGM_AREA_COORDINATES: Record<string, GeoCoordinates> = {
  sekip: { lat: -7.7682, lng: 110.3765 },
  pogung: { lat: -7.7652, lng: 110.3768 },
  sendowo: { lat: -7.7695, lng: 110.3735 },
  'jl. kaliurang': { lat: -7.7568, lng: 110.3822 },
  jakal: { lat: -7.7568, lng: 110.3822 },
  klebengan: { lat: -7.772, lng: 110.3848 },
  karangmalang: { lat: -7.7745, lng: 110.3878 },
  blimbingsari: { lat: -7.7615, lng: 110.3752 },
  gejayan: { lat: -7.7678, lng: 110.3998 },
  terban: { lat: -7.7775, lng: 110.3742 },
};

interface RealLandmark {
  id: string;
  name: string;
  category: FacilityCategory;
  lat: number;
  lng: number;
}

/** Curated real Yogyakarta / UGM-vicinity landmarks shown when inside a kos's 500m walking radius */
const UGM_REAL_LANDMARKS: RealLandmark[] = [
  // Bus Stops (Trans Jogja & Campus Shuttle)
  { id: 'lm-bus-sardjito', name: 'Halte Trans Jogja RSUP Dr. Sardjito', category: 'busStops', lat: -7.7688, lng: 110.3739 },
  { id: 'lm-bus-teknik', name: 'Halte Trans Jogja Fakultas Teknik UGM', category: 'busStops', lat: -7.7664, lng: 110.3748 },
  { id: 'lm-bus-kopma', name: 'Halte Trans Jogja Kopma UGM / Sekip', category: 'busStops', lat: -7.7701, lng: 110.3774 },
  { id: 'lm-bus-jakal5', name: 'Halte Trans Jogja Jl. Kaliurang KM 5', category: 'busStops', lat: -7.7582, lng: 110.3818 },
  { id: 'lm-bus-jakal55', name: 'Halte Trans Jogja Kentungan / Jakal', category: 'busStops', lat: -7.7549, lng: 110.3834 },
  { id: 'lm-bus-lembah', name: 'Halte Trans Jogja Lembah UGM', category: 'busStops', lat: -7.7734, lng: 110.3838 },
  { id: 'lm-bus-uny', name: 'Halte Trans Jogja Colombo / UNY', category: 'busStops', lat: -7.7764, lng: 110.3886 },
  { id: 'lm-bus-gejayan', name: 'Halte Trans Jogja Gejayan / Affandi', category: 'busStops', lat: -7.7684, lng: 110.3982 },
  { id: 'lm-bus-blimbing', name: 'Halte Trans Jogja Monjali / Pogung', category: 'busStops', lat: -7.7628, lng: 110.3776 },

  // Health Facilities
  { id: 'lm-health-sardjito', name: 'RSUP Dr. Sardjito', category: 'healthFacilities', lat: -7.7686, lng: 110.3735 },
  { id: 'lm-health-gmc', name: 'GMC Health Center UGM', category: 'healthFacilities', lat: -7.7691, lng: 110.3779 },
  { id: 'lm-health-fkg', name: 'RSGM Prof. Soedomo UGM', category: 'healthFacilities', lat: -7.7698, lng: 110.3744 },
  { id: 'lm-health-k24-pogung', name: 'Apotek K-24 Pogung Baru', category: 'healthFacilities', lat: -7.7646, lng: 110.3772 },
  { id: 'lm-health-sekip', name: 'Apotek Sekip / Kimia Farma', category: 'healthFacilities', lat: -7.7675, lng: 110.3769 },
  { id: 'lm-health-jakal', name: 'Klinik Pratama & Apotek Jakal KM 5', category: 'healthFacilities', lat: -7.7575, lng: 110.3814 },
  { id: 'lm-health-uny', name: 'Klinik Kesehatan Karangmalang', category: 'healthFacilities', lat: -7.7741, lng: 110.3865 },
  { id: 'lm-health-gejayan', name: 'Apotek K-24 Gejayan', category: 'healthFacilities', lat: -7.7672, lng: 110.3986 },

  // Masjid Nearby
  { id: 'lm-masjid-kampus', name: 'Masjid Kampus UGM', category: 'masjidNearby', lat: -7.7731, lng: 110.3806 },
  { id: 'lm-masjid-pogung', name: 'Masjid Al-Ashri Pogung Rejo', category: 'masjidNearby', lat: -7.7641, lng: 110.3758 },
  { id: 'lm-masjid-pogungbaru', name: 'Masjid Pogung Raya', category: 'masjidNearby', lat: -7.7659, lng: 110.3782 },
  { id: 'lm-masjid-sendowo', name: 'Masjid As-Syifa Sendowo', category: 'masjidNearby', lat: -7.7704, lng: 110.3728 },
  { id: 'lm-masjid-sekip', name: 'Masjid Sekip Blok M', category: 'masjidNearby', lat: -7.7679, lng: 110.3752 },
  { id: 'lm-masjid-klebengan', name: 'Masjid Al-Hidayah Klebengan', category: 'masjidNearby', lat: -7.7715, lng: 110.3859 },
  { id: 'lm-masjid-karang', name: 'Masjid Mujahidin Karangmalang', category: 'masjidNearby', lat: -7.7752, lng: 110.3869 },
  { id: 'lm-masjid-jakal', name: 'Masjid Al-Falah Jakal KM 5.5', category: 'masjidNearby', lat: -7.7562, lng: 110.3808 },
  { id: 'lm-masjid-gejayan', name: 'Masjid At-Taqwa Gejayan', category: 'masjidNearby', lat: -7.7689, lng: 110.3991 },

  // Restaurants & Warung
  { id: 'lm-warung-sgpc', name: 'SGPC Bu Wiryo 1959', category: 'warungNearby', lat: -7.7718, lng: 110.3832 },
  { id: 'lm-warung-burjo-pogung', name: 'Warmindo & Burjo Pogung Baru', category: 'warungNearby', lat: -7.7648, lng: 110.3763 },
  { id: 'lm-warung-sendowo', name: 'Kantin Mahasiswa Sendowo', category: 'warungNearby', lat: -7.7691, lng: 110.3724 },
  { id: 'lm-warung-sekip', name: 'Warung Makan Sekip UGM', category: 'warungNearby', lat: -7.7685, lng: 110.3772 },
  { id: 'lm-warung-ss-jakal', name: 'Waroeng SS Jl. Kaliurang', category: 'warungNearby', lat: -7.7571, lng: 110.3826 },
  { id: 'lm-warung-gejayan', name: 'Kuliner Malam Gejayan', category: 'warungNearby', lat: -7.7674, lng: 110.3992 },
  { id: 'lm-warung-karang', name: 'Pujasera Karangmalang', category: 'warungNearby', lat: -7.7748, lng: 110.3885 },
];

const SYNTHETIC_NAME_TEMPLATES: Record<FacilityCategory, string[]> = {
  busStops: [
    'Trans Jogja Feeder Stop',
    'Campus Shuttle Point',
    'Corridor Bus Shelter',
    'Main Road Bus Stop',
  ],
  healthFacilities: [
    '24h Pharmacy (Apotek)',
    'Student Medical Clinic',
    'Dental & General Practice',
    'Neighborhood Health Post',
  ],
  masjidNearby: [
    'Musholla Lingkungan',
    'Masjid Al-Ikhlas',
    'Masjid Nurul Huda',
    'Masjid Al-Mujahidin',
  ],
  warungNearby: [
    'Warung Burjo & Warmindo',
    'Warung Padang Mahasiswa',
    'Ayam Geprek & Penyetan',
    'Angkringan & Kopi',
    'Warteg Hemat',
    'Student Study Café',
    'Soto & Bakso Stall',
    'Nasi Goreng & Mie Jawa',
  ],
};

export function haversineDistanceMeters(a: GeoCoordinates, b: GeoCoordinates): number {
  const R = 6371000; // Earth radius in meters
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function haversineDistanceKm(a: GeoCoordinates, b: GeoCoordinates): number {
  return haversineDistanceMeters(a, b) / 1000;
}

export function suggestCoordinatesForArea(area: string): GeoCoordinates {
  const key = area.trim().toLowerCase();
  for (const [k, coord] of Object.entries(UGM_AREA_COORDINATES)) {
    if (key.includes(k)) return { ...coord };
  }
  return { lat: -7.7668, lng: 110.3792 };
}

export function getKosCoordinates(alt: KosAlternative): GeoCoordinates {
  if (
    alt.coordinates &&
    Number.isFinite(alt.coordinates.lat) &&
    Number.isFinite(alt.coordinates.lng)
  ) {
    return alt.coordinates;
  }
  return suggestCoordinatesForArea(alt.area);
}

/** Simple deterministic hash -> [0, 1) */
function seededUnit(seedStr: string): number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}

function offsetMeters(
  origin: GeoCoordinates,
  distanceMeters: number,
  angleRad: number
): GeoCoordinates {
  const metersPerDegLat = 111320;
  const metersPerDegLng = 111320 * Math.cos((origin.lat * Math.PI) / 180);
  return {
    lat: origin.lat + (distanceMeters * Math.sin(angleRad)) / metersPerDegLat,
    lng: origin.lng + (distanceMeters * Math.cos(angleRad)) / metersPerDegLng,
  };
}

const CATEGORIES: FacilityCategory[] = [
  'busStops',
  'healthFacilities',
  'masjidNearby',
  'warungNearby',
];

/**
 * Generates exact 1-to-1 POI dots matching C6.1–C6.4 counts strictly within the 500m walking radius.
 * Real Yogyakarta landmarks within 500m are prioritized first, and any remaining count uses deterministic
 * golden-angle spacing inside 90m–440m so the visual dots never overlap the kos pin or each other.
 */
export function generateNearbyPoisForKos(alt: KosAlternative): NearbyPoi[] {
  const origin = getKosCoordinates(alt);
  const result: NearbyPoi[] = [];

  CATEGORIES.forEach((category, catIdx) => {
    const targetCount = Math.max(0, Math.round(alt.values[category] ?? 0));
    if (targetCount === 0) return;

    // 1. Pick real landmarks inside 480m sorted by proximity
    const realInRadius = UGM_REAL_LANDMARKS.filter((lm) => lm.category === category)
      .map((lm) => ({
        lm,
        dist: haversineDistanceMeters(origin, { lat: lm.lat, lng: lm.lng }),
      }))
      .filter((x) => x.dist >= 25 && x.dist <= WALKING_RADIUS_METERS - 20)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, targetCount);

    for (const { lm, dist } of realInRadius) {
      result.push({
        id: `${alt.id}-${lm.id}`,
        name: lm.name,
        category,
        lat: lm.lat,
        lng: lm.lng,
        distanceMeters: Math.round(dist),
        isRealLandmark: true,
      });
    }

    // 2. Fill remaining dots deterministically inside [85m, 440m]
    const remaining = targetCount - realInRadius.length;
    const templates = SYNTHETIC_NAME_TEMPLATES[category];
    const baseAngleOffset = (catIdx * Math.PI) / 2 + seededUnit(`${alt.id}:${category}`) * 1.2;
    const goldenAngle = 2.399963229728653;

    for (let k = 0; k < remaining; k++) {
      const seed = `${alt.id}:${category}:${k}`;
      const rFrac = 0.2 + 0.72 * ((k + 0.5 + 0.35 * seededUnit(seed)) / Math.max(1, remaining + 0.4));
      const distMeters = Math.min(445, Math.max(85, Math.round(rFrac * 440)));
      const angle = baseAngleOffset + k * goldenAngle + seededUnit(`${seed}:ang`) * 0.25;
      const pt = offsetMeters(origin, distMeters, angle);
      const actualDist = Math.round(haversineDistanceMeters(origin, pt));
      const label = templates[k % templates.length];

      result.push({
        id: `${alt.id}-${category}-syn-${k}`,
        name: `${label} (${alt.area} #${k + 1})`,
        category,
        lat: pt.lat,
        lng: pt.lng,
        distanceMeters: actualDist,
        isRealLandmark: false,
      });
    }
  });

  return result;
}
