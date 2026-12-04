import type { Criterion, KosAlternative, LeafCriterion } from '../types/dss';

export function pairKey(idA: string, idB: string): string {
  return `${idA}__${idB}`;
}

export function getLeafCriteria(criteria: Criterion[]): LeafCriterion[] {
  const leaves: LeafCriterion[] = [];
  for (const c of criteria) {
    if (c.subCriteria && c.subCriteria.length > 0) {
      for (const s of c.subCriteria) {
        leaves.push({
          id: s.id,
          code: s.code,
          name: s.name,
          type: s.type,
          unit: s.unit,
          parentId: c.id,
          parentCode: c.code,
          parentName: c.name,
        });
      }
    } else {
      leaves.push({
        id: c.id,
        code: c.code,
        name: c.name,
        type: c.type,
        unit: c.unit,
        min: c.min,
        max: c.max,
      });
    }
  }
  return leaves;
}

export const DEFAULT_CRITERIA: Criterion[] = [
  {
    id: 'monthlyRent',
    code: 'C1',
    name: 'Monthly Rent',
    type: 'cost',
    unit: 'IDR/month',
    description: 'Monthly accommodation rent in Indonesian Rupiah (lower is better).',
  },
  {
    id: 'distanceToUgm',
    code: 'C2',
    name: 'Distance to UGM',
    type: 'cost',
    unit: 'km',
    description: 'Distance to UGM Bulaksumur central campus in kilometers (closer is better).',
  },
  {
    id: 'roomSize',
    code: 'C3',
    name: 'Room Size',
    type: 'benefit',
    unit: 'm²',
    description: 'Usable bedroom floor area in square meters.',
  },
  {
    id: 'facilities',
    code: 'C4',
    name: 'Room & Building Facilities',
    type: 'benefit',
    unit: '1–10',
    min: 1,
    max: 10,
    description: 'Rating covering AC, private bathroom, Wi-Fi, water heater, shared kitchen, and parking.',
  },
  {
    id: 'security',
    code: 'C5',
    name: 'Security & Environment',
    type: 'benefit',
    unit: '1–10',
    min: 1,
    max: 10,
    description: 'Rating covering CCTV, 24h access gate, neighborhood quietness, and cleanliness.',
  },
  {
    id: 'publicFacilities',
    code: 'C6',
    name: 'Nearby Public Facilities',
    type: 'benefit',
    unit: '500m radius',
    description: 'Walking-radius (~500m) access to public amenities around the kos.',
    subCriteria: [
      {
        id: 'busStops',
        code: 'C6.1',
        name: 'Bus Stops',
        type: 'benefit',
        unit: 'count (500m)',
        description: 'Trans Jogja / campus shuttle stops within 500m walking radius.',
      },
      {
        id: 'healthFacilities',
        code: 'C6.2',
        name: 'Health Facilities',
        type: 'benefit',
        unit: 'count (500m)',
        description: 'Clinics, pharmacies, GMC Health Center, or RSUP Dr. Sardjito access within 500m.',
      },
      {
        id: 'masjidNearby',
        code: 'C6.3',
        name: 'Masjid Nearby',
        type: 'benefit',
        unit: 'count (500m)',
        description: 'Masjid or musholla within 500m walking radius.',
      },
      {
        id: 'warungNearby',
        code: 'C6.4',
        name: 'Restaurants & Warung',
        type: 'benefit',
        unit: 'count (500m)',
        description: 'Warung makan, burjo, and student cafés within 500m walking radius.',
      },
    ],
  },
];

export const DEFAULT_ALTERNATIVES: KosAlternative[] = [
  {
    id: 'A1',
    code: 'A1',
    name: 'Pondok Mahasiswa Sekip',
    area: 'Sekip',
    genderType: 'Campur',
    notes: 'Walking distance to UGM core & GMC; older building with compact rooms.',
    enabled: true,
    coordinates: { lat: -7.7682, lng: 110.3765 },
    scoreNotes: {
      facilities:
        'Fan room (+0.5), clean shared bath (+1.0), stable Wi-Fi (+1.5), furnished desk/bed (+1.5), shared kitchen (+1.0), covered bike parking (+1.0) = 6.5/10.',
      security:
        'Entry CCTV (+1.5), locked night gate (+1.5), moderate Sekip student activity (+1.5), clean corridors (+1.5), well-lit paved street (+1.5) = 7.5/10.',
    },
    values: {
      monthlyRent: 1150000,
      distanceToUgm: 0.35,
      roomSize: 10,
      facilities: 6.5,
      security: 7.5,
      busStops: 3,
      healthFacilities: 4,
      masjidNearby: 3,
      warungNearby: 12,
    },
  },
  {
    id: 'A2',
    code: 'A2',
    name: 'Kos Pogung Baru Residence',
    area: 'Pogung',
    genderType: 'Putra',
    notes: 'Popular near Teknik & FMIPA; lively student neighborhood with plenty of warung.',
    enabled: true,
    coordinates: { lat: -7.7652, lng: 110.3768 },
    scoreNotes: {
      facilities:
        'AC (+2.0), private en-suite bath (+2.0), fast Wi-Fi (+1.5), furnished desk/wardrobe (+1.5), covered motorcycle parking (+1.0) = 8.0/10.',
      security:
        '24h CCTV (+2.0), gated access with caretaker (+1.5), lively student alley (+1.5), well-maintained building (+1.5), well-lit flood-free road (+1.5) = 8.0/10.',
    },
    values: {
      monthlyRent: 1350000,
      distanceToUgm: 0.6,
      roomSize: 12,
      facilities: 8.0,
      security: 8.0,
      busStops: 2,
      healthFacilities: 3,
      masjidNearby: 4,
      warungNearby: 18,
    },
  },
  {
    id: 'A3',
    code: 'A3',
    name: 'Wisma Sendowo Asri',
    area: 'Sendowo',
    genderType: 'Putri',
    notes: 'Quiet, secure alley next to FKKMK & RSUP Dr. Sardjito; strong healthcare proximity.',
    enabled: true,
    coordinates: { lat: -7.7695, lng: 110.3735 },
    scoreNotes: {
      facilities:
        'AC (+2.0), private bath (+2.0), high-speed Wi-Fi (+1.5), furnished room (+1.5), shared kitchen/laundry (+1.0), bike parking (+0.5) = 8.5/10.',
      security:
        '24h multi-point CCTV (+2.5), guarded gate & keycard (+2.0), quiet Sendowo study alley (+2.0), spotless maintenance (+1.5), well-lit lane (+1.0) = 9.0/10.',
    },
    values: {
      monthlyRent: 1650000,
      distanceToUgm: 0.5,
      roomSize: 14,
      facilities: 8.5,
      security: 9.0,
      busStops: 2,
      healthFacilities: 5,
      masjidNearby: 3,
      warungNearby: 14,
    },
  },
  {
    id: 'A4',
    code: 'A4',
    name: 'Kos Eksklusif Jakal KM 5.5',
    area: 'Jl. Kaliurang',
    genderType: 'Campur',
    notes: 'Modern exclusive rooms with AC, water heater, CCTV, and strong Trans Jogja access.',
    enabled: true,
    coordinates: { lat: -7.7568, lng: 110.3822 },
    scoreNotes: {
      facilities:
        'AC (+2.0), private bath (+2.0), fiber Wi-Fi (+1.5), full modern furniture (+1.5), water heater (+1.0), pantry/laundry (+1.0), car & bike parking (+0.5) = 9.5/10.',
      security:
        '24h multi-angle CCTV (+2.5), smart keycard + night guard (+2.0), quiet sound-insulated rooms (+2.0), routine housekeeping (+1.5), bright main corridor (+1.5) = 9.5/10.',
    },
    values: {
      monthlyRent: 2250000,
      distanceToUgm: 1.8,
      roomSize: 18,
      facilities: 9.5,
      security: 9.5,
      busStops: 4,
      healthFacilities: 4,
      masjidNearby: 2,
      warungNearby: 20,
    },
  },
  {
    id: 'A5',
    code: 'A5',
    name: 'Kos Griya Klebengan',
    area: 'Klebengan',
    genderType: 'Putra',
    notes: 'Affordable kos near FEB, Psikologi, and Lembah UGM; modest facilities.',
    enabled: true,
    coordinates: { lat: -7.772, lng: 110.3848 },
    scoreNotes: {
      facilities:
        'Fan room (+0.5), shared bath (+1.0), standard Wi-Fi (+1.5), basic bed/desk (+1.0), shared kitchen (+1.0), covered bike parking (+1.0) = 6.0/10.',
      security:
        'Entry CCTV (+1.5), padlocked gate (+1.5), calm residential Klebengan (+1.5), tidy upkeep (+1.5), lit neighborhood street (+1.0) = 7.0/10.',
    },
    values: {
      monthlyRent: 950000,
      distanceToUgm: 0.8,
      roomSize: 11,
      facilities: 6.0,
      security: 7.0,
      busStops: 2,
      healthFacilities: 2,
      masjidNearby: 3,
      warungNearby: 15,
    },
  },
  {
    id: 'A6',
    code: 'A6',
    name: 'Kos Karangmalang Smart',
    area: 'Karangmalang',
    genderType: 'Putri',
    notes: 'Balanced value on UGM–UNY border with fast Wi-Fi and clean shared kitchen.',
    enabled: true,
    coordinates: { lat: -7.7745, lng: 110.3878 },
    scoreNotes: {
      facilities:
        'AC (+2.0), private bath (+1.8), fast Wi-Fi (+1.5), furnished desk/wardrobe (+1.2), shared kitchen (+0.8), bike parking (+0.5) = 7.8/10.',
      security:
        '24h CCTV (+2.2), resident key gate (+1.8), calm UGM–UNY border street (+1.5), clean common rooms (+1.5), well-lit drainage (+1.2) = 8.2/10.',
    },
    values: {
      monthlyRent: 1250000,
      distanceToUgm: 1.2,
      roomSize: 14,
      facilities: 7.8,
      security: 8.2,
      busStops: 3,
      healthFacilities: 3,
      masjidNearby: 3,
      warungNearby: 16,
    },
  },
  {
    id: 'A7',
    code: 'A7',
    name: 'Kos Hemat Blimbingsari',
    area: 'Blimbingsari',
    genderType: 'Putra',
    notes: 'Lowest monthly rent option near Pogung–Jakal corridor; fan room & shared bath.',
    enabled: true,
    coordinates: { lat: -7.7615, lng: 110.3752 },
    scoreNotes: {
      facilities:
        'Fan only (+0.5), shared bath (+1.0), basic Wi-Fi (+1.0), minimal bed/table (+1.0), shared sink (+0.5), open motorcycle parking (+1.0) = 5.0/10.',
      security:
        'On-site caretaker (+1.5), manual locked gate (+1.5), dense lively alley (+1.0), basic cleanliness (+1.5), standard street lighting (+1.0) = 6.5/10.',
    },
    values: {
      monthlyRent: 750000,
      distanceToUgm: 1.1,
      roomSize: 9,
      facilities: 5.0,
      security: 6.5,
      busStops: 1,
      healthFacilities: 2,
      masjidNearby: 2,
      warungNearby: 10,
    },
  },
  {
    id: 'A8',
    code: 'A8',
    name: 'Paviliun Gejayan Garden',
    area: 'Gejayan',
    genderType: 'Campur',
    notes: 'Spacious studio-style room in vibrant culinary corridor; farthest commute to UGM.',
    enabled: true,
    coordinates: { lat: -7.7678, lng: 110.3998 },
    scoreNotes: {
      facilities:
        'AC (+2.0), private bath (+2.0), fast Wi-Fi (+1.5), studio furniture (+1.5), water heater (+1.0), pantry & covered parking (+1.0) = 9.0/10.',
      security:
        '24h CCTV (+2.5), guarded compound gate (+2.0), quiet setback off Gejayan road (+1.5), clean garden (+1.5), flood-free lit access (+1.0) = 8.5/10.',
    },
    values: {
      monthlyRent: 1850000,
      distanceToUgm: 2.5,
      roomSize: 20,
      facilities: 9.0,
      security: 8.5,
      busStops: 4,
      healthFacilities: 3,
      masjidNearby: 2,
      warungNearby: 22,
    },
  },
];
