import type { Criterion, DssState, GenderType, KosAlternative, LeafCriterion, ValidationResult } from '../types/dss';
import { getLeafCriteria } from '../data/ugmKosDataset';

const MIN_SAATY = 1 / 9 - 1e-6;
const MAX_SAATY = 9 + 1e-6;
const VALID_GENDERS: GenderType[] = ['Putra', 'Putri', 'Campur'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateAlternativeValues(
  values: Record<string, number>,
  leafCriteria: LeafCriterion[]
): string[] {
  const errors: string[] = [];
  for (const leaf of leafCriteria) {
    const val = values[leaf.id];
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      errors.push(`${leaf.name} (${leaf.code}) must be a valid finite number.`);
      continue;
    }
    if (leaf.type === 'cost' && val <= 0) {
      errors.push(`${leaf.name} (${leaf.code}) is a Cost criterion and must be greater than 0.`);
    } else if (leaf.type === 'benefit' && val < 0) {
      errors.push(`${leaf.name} (${leaf.code}) is a Benefit criterion and must be 0 or greater.`);
    }
  }
  return errors;
}

function validatePairwiseMap(map: unknown, label: string, errors: string[]): void {
  if (!isRecord(map)) {
    errors.push(`${label} must be an object mapping criterion pairs to numbers.`);
    return;
  }
  for (const [key, val] of Object.entries(map)) {
    if (typeof val !== 'number' || !Number.isFinite(val) || val < MIN_SAATY || val > MAX_SAATY) {
      errors.push(`${label} entry "${key}" must be a finite Saaty value between 1/9 and 9.`);
    }
  }
}

export function validateDssState(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isRecord(input)) {
    return { valid: false, errors: ['State must be a valid JSON object.'] };
  }

  if (input.schemaVersion !== 1) {
    errors.push('Unsupported or missing schemaVersion (expected 1).');
  }

  if (!Array.isArray(input.criteria) || input.criteria.length < 2) {
    errors.push('At least 2 Level-1 criteria are required.');
    return { valid: false, errors };
  }

  const criteria = input.criteria as Criterion[];
  const allHierarchyIds = new Set<string>();

  for (const c of criteria) {
    if (
      !isRecord(c) ||
      !isNonEmptyString(c.id) ||
      !isNonEmptyString(c.name) ||
      !isNonEmptyString(c.code) ||
      typeof c.unit !== 'string'
    ) {
      errors.push('Every criterion must have non-empty id, code, name, and a string unit.');
      continue;
    }
    if (c.id.includes('__')) {
      errors.push(`Criterion id "${c.id}" cannot contain "__" delimiter.`);
    }
    if (c.type !== 'benefit' && c.type !== 'cost') {
      errors.push(`Criterion "${c.name}" has invalid type (expected benefit or cost).`);
    }
    if (allHierarchyIds.has(c.id)) {
      errors.push(`Duplicate criterion/sub-criterion id "${c.id}".`);
    }
    allHierarchyIds.add(c.id);

    if (c.subCriteria !== undefined) {
      if (!Array.isArray(c.subCriteria)) {
        errors.push(`Criterion "${c.name}" subCriteria must be an array.`);
      } else if (c.subCriteria.length === 1) {
        errors.push(`Criterion "${c.name}" must have either 0 or at least 2 sub-criteria.`);
      } else {
        for (const s of c.subCriteria) {
          if (
            !isRecord(s) ||
            !isNonEmptyString(s.id) ||
            !isNonEmptyString(s.name) ||
            !isNonEmptyString(s.code) ||
            typeof s.unit !== 'string'
          ) {
            errors.push(`Invalid sub-criterion under "${c.name}" (non-empty id, code, name, and unit required).`);
            continue;
          }
          if (s.id.includes('__')) {
            errors.push(`Sub-criterion id "${s.id}" cannot contain "__" delimiter.`);
          }
          if (s.type !== 'benefit' && s.type !== 'cost') {
            errors.push(`Sub-criterion "${s.name}" has invalid type.`);
          }
          if (allHierarchyIds.has(s.id)) {
            errors.push(`Duplicate cross-level criterion/sub-criterion id "${s.id}".`);
          }
          allHierarchyIds.add(s.id);
        }
      }
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const leafCriteria = getLeafCriteria(criteria);

  if (!Array.isArray(input.alternatives)) {
    errors.push('Alternatives must be an array.');
  } else {
    const altIds = new Set<string>();
    for (const rawAlt of input.alternatives) {
      if (!isRecord(rawAlt) || !isNonEmptyString(rawAlt.id) || !isNonEmptyString(rawAlt.name)) {
        errors.push('Every alternative must have a non-empty id and name.');
        continue;
      }
      if (!isNonEmptyString(rawAlt.code)) {
        errors.push(`Alternative "${rawAlt.name}" is missing a valid code string.`);
      }
      if (!isNonEmptyString(rawAlt.area)) {
        errors.push(`Alternative "${rawAlt.name}" is missing a valid area string.`);
      }
      if (typeof rawAlt.notes !== 'string') {
        errors.push(`Alternative "${rawAlt.name}" must have a string notes field.`);
      }
      if (typeof rawAlt.enabled !== 'boolean') {
        errors.push(`Alternative "${rawAlt.name}" must have a boolean enabled flag.`);
      }
      if (
        typeof rawAlt.genderType !== 'string' ||
        !VALID_GENDERS.includes(rawAlt.genderType as GenderType)
      ) {
        errors.push(
          `Alternative "${rawAlt.name}" has invalid genderType (expected Putra, Putri, or Campur).`
        );
      }
      if (rawAlt.coordinates !== undefined) {
        if (
          !isRecord(rawAlt.coordinates) ||
          typeof rawAlt.coordinates.lat !== 'number' ||
          typeof rawAlt.coordinates.lng !== 'number' ||
          !Number.isFinite(rawAlt.coordinates.lat) ||
          !Number.isFinite(rawAlt.coordinates.lng) ||
          rawAlt.coordinates.lat < -90 ||
          rawAlt.coordinates.lat > 90 ||
          rawAlt.coordinates.lng < -180 ||
          rawAlt.coordinates.lng > 180
        ) {
          errors.push(`Alternative "${rawAlt.name}" has invalid coordinates.`);
        }
      }
      if (rawAlt.scoreNotes !== undefined) {
        if (
          !isRecord(rawAlt.scoreNotes) ||
          Object.values(rawAlt.scoreNotes).some((v) => typeof v !== 'string')
        ) {
          errors.push(`Alternative "${rawAlt.name}" has invalid scoreNotes (must map to strings).`);
        }
      }

      if (altIds.has(rawAlt.id)) {
        errors.push(`Duplicate alternative id "${rawAlt.id}".`);
      }
      altIds.add(rawAlt.id);

      const alt = rawAlt as unknown as KosAlternative;
      if (!isRecord(alt.values)) {
        errors.push(`Alternative "${alt.name}" is missing values object.`);
        continue;
      }
      const altErrors = validateAlternativeValues(alt.values, leafCriteria);
      for (const err of altErrors) {
        errors.push(`${alt.name}: ${err}`);
      }
    }
  }

  validatePairwiseMap(input.level1Pairs, 'level1Pairs', errors);

  if (!isRecord(input.subPairs)) {
    errors.push('subPairs must be an object.');
  } else {
    for (const [parentId, subMap] of Object.entries(input.subPairs)) {
      validatePairwiseMap(subMap, `subPairs.${parentId}`, errors);
    }
  }

  const candidate = input as Partial<DssState>;
  if (candidate.activePresetId !== null && typeof candidate.activePresetId !== 'string') {
    errors.push('activePresetId must be a string or null.');
  }

  return { valid: errors.length === 0, errors };
}
