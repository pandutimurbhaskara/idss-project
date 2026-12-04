import type { ScoringRubric } from '../types/dss';

export const SCORING_RUBRICS: Record<'facilities' | 'security', ScoringRubric> = {
  facilities: {
    criterionId: 'facilities',
    code: 'C4',
    title: 'Room & Building Facilities Scoring Rubric (1–10)',
    summary:
      'Quantitative additive point rubric summing up to 10.0 points based on verified in-room and shared building amenities.',
    maxScore: 10,
    items: [
      { label: 'Air Conditioning (AC)', points: 2.0, detail: '2.0 full AC · 0.5 fan-only' },
      { label: 'Private En-Suite Bathroom', points: 2.0, detail: '2.0 en-suite · 1.0 clean shared bath' },
      { label: 'High-Speed Wi-Fi', points: 1.5, detail: '1.5 fiber/stable Wi-Fi · 1.0 basic Wi-Fi' },
      { label: 'Furnished Desk, Bed & Wardrobe', points: 1.5, detail: '1.5 complete · 1.0 basic' },
      { label: 'Water Heater', points: 1.0, detail: '1.0 hot shower available' },
      { label: 'Shared Kitchen / Laundry', points: 1.0, detail: '1.0 pantry + laundry access' },
      { label: 'Covered Parking', points: 1.0, detail: '1.0 sheltered motorcycle/car parking' },
    ],
  },
  security: {
    criterionId: 'security',
    code: 'C5',
    title: 'Security & Environment Scoring Rubric (1–10)',
    summary:
      'Quantitative additive point rubric summing up to 10.0 points measuring physical safety, study quietness, cleanliness, and street environment.',
    maxScore: 10,
    items: [
      { label: '24/7 CCTV Monitoring', points: 2.5, detail: '2.5 multi-angle 24h · 1.5 entry-only' },
      { label: 'Controlled Gate / Keycard / Caretaker', points: 2.0, detail: '2.0 keycard/guard · 1.5 locked gate' },
      { label: 'Quiet Study Atmosphere', points: 2.0, detail: '2.0 calm alley · 1.0 busy roadside' },
      { label: 'Cleanliness & Maintenance', points: 2.0, detail: '2.0 housekeeping/spotless · 1.5 tidy' },
      { label: 'Well-Lit & Flood-Free Access', points: 1.5, detail: '1.5 paved lit street · 1.0 narrow lane' },
    ],
  },
};
