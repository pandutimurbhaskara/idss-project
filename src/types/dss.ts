export type CriterionType = 'benefit' | 'cost';
export type GenderType = 'Putra' | 'Putri' | 'Campur';
export type TabId = 'catalog' | 'map' | 'ahp' | 'topsis' | 'saw' | 'comparison';
export type FacilityCategory = 'busStops' | 'healthFacilities' | 'masjidNearby' | 'warungNearby';

export interface GeoCoordinates {
  lat: number;
  lng: number;
}

export interface NearbyPoi {
  id: string;
  name: string;
  category: FacilityCategory;
  lat: number;
  lng: number;
  distanceMeters: number;
  isRealLandmark: boolean;
}

export interface ScoringRubricItem {
  label: string;
  points: number;
  detail: string;
}

export interface ScoringRubric {
  criterionId: string;
  code: string;
  title: string;
  summary: string;
  maxScore: number;
  items: ScoringRubricItem[];
}

export interface SubCriterion {
  id: string;
  code: string;
  name: string;
  type: CriterionType;
  unit: string;
  description?: string;
}

export interface Criterion {
  id: string;
  code: string;
  name: string;
  type: CriterionType;
  unit: string;
  description?: string;
  min?: number;
  max?: number;
  subCriteria?: SubCriterion[];
}

export interface LeafCriterion {
  id: string;
  code: string;
  name: string;
  type: CriterionType;
  unit: string;
  parentId?: string;
  parentCode?: string;
  parentName?: string;
  min?: number;
  max?: number;
}

export interface KosAlternative {
  id: string;
  code: string;
  name: string;
  area: string;
  genderType: GenderType;
  notes: string;
  enabled: boolean;
  values: Record<string, number>;
  coordinates?: GeoCoordinates;
  scoreNotes?: Record<string, string>;
}

/** Upper-triangle pairwise judgments keyed by `${idA}__${idB}` storing Saaty values in [1/9, 9]. */
export type PairwiseMap = Record<string, number>;

export interface AhpPreset {
  id: string;
  name: string;
  description: string;
  level1Pairs: PairwiseMap;
  subPairs: Record<string, PairwiseMap>;
}

export interface DssState {
  schemaVersion: 1;
  criteria: Criterion[];
  alternatives: KosAlternative[];
  level1Pairs: PairwiseMap;
  subPairs: Record<string, PairwiseMap>;
  activePresetId: string | null;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export interface InconsistencyHint {
  idA: string;
  idB: string;
  currentValue: number;
  suggestedValue: number;
  deviationRatio: number;
}

export interface AhpMatrixResult {
  ids: string[];
  pairwiseMatrix: number[][];
  columnSums: number[];
  normalizedMatrix: number[][];
  priorityVector: number[];
  weightedSumVector: number[];
  consistencyVector: number[];
  lambdaMax: number;
  ci: number;
  ri: number;
  cr: number;
  isConsistent: boolean;
  topInconsistentPair: InconsistencyHint | null;
}

export interface MultiLevelAhpResult {
  level1: AhpMatrixResult;
  subResults: Record<string, AhpMatrixResult>;
  globalLeafWeights: Record<string, number>;
  cih2: number;
  rih2: number;
  crh2: number;
  isHierarchyConsistent: boolean;
}

export interface ScoredAlternative {
  alternativeId: string;
  score: number;
  rank: number;
}

export interface AhpRankingResult {
  alternativeIds: string[];
  priorityMatrix: number[][];
  scores: ScoredAlternative[];
}

export interface TopsisResult {
  alternativeIds: string[];
  leafIds: string[];
  decisionMatrix: number[][];
  columnNorms: number[];
  normalizedMatrix: number[][];
  weightedMatrix: number[][];
  idealPositive: number[];
  idealNegative: number[];
  distancePositive: number[];
  distanceNegative: number[];
  scores: ScoredAlternative[];
}

export interface SawResult {
  alternativeIds: string[];
  leafIds: string[];
  decisionMatrix: number[][];
  columnExtremes: number[];
  normalizedMatrix: number[][];
  weightedMatrix: number[][];
  scores: ScoredAlternative[];
}

export type ConsensusLevel = 'full' | 'majority' | 'divergent';

export interface ComparisonRow {
  alternativeId: string;
  code: string;
  name: string;
  area: string;
  ahpScore: number;
  ahpRank: number;
  topsisScore: number;
  topsisRank: number;
  sawScore: number;
  sawRank: number;
  averageRank: number;
  rankSpread: number;
}

export interface ComparisonResult {
  rows: ComparisonRow[];
  topPicks: {
    ahp: string;
    topsis: string;
    saw: string;
  };
  consensusLevel: ConsensusLevel;
  consensusWinnerId: string | null;
  spearman: {
    ahpTopsis: number;
    ahpSaw: number;
    topsisSaw: number;
  };
}

export interface SensitivityResult {
  level1Weights: Record<string, number>;
  globalLeafWeights: Record<string, number>;
  ahp: AhpRankingResult;
  topsis: TopsisResult;
  saw: SawResult;
  comparison: ComparisonResult;
  anyTopPickChanged: boolean;
  changedMethods: {
    ahp: boolean;
    topsis: boolean;
    saw: boolean;
  };
}
