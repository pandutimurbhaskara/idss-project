import type {
  AhpMatrixResult,
  KosAlternative,
  LeafCriterion,
  SawResult,
  TopsisResult,
} from '../types/dss';

export interface CellExplanation {
  title: string;
  formula: string;
  formulaLatex: string;
  substitution: string;
  substitutionLatex: string;
  result: string;
  note?: string;
}

function fmtRaw(val: number, leaf?: LeafCriterion): string {
  if (leaf?.id === 'monthlyRent') {
    return Math.round(val).toLocaleString('id-ID');
  }
  return Number.isInteger(val) ? String(val) : val.toFixed(2);
}

function fmtRawLatex(val: number, leaf?: LeafCriterion): string {
  if (leaf?.id === 'monthlyRent') {
    return Math.round(val)
      .toLocaleString('en-US')
      .replace(/,/g, '{,}');
  }
  return Number.isInteger(val) ? String(val) : val.toFixed(2);
}

function fmt4(val: number): string {
  return val.toFixed(4);
}

function fmtExpLatex(val: number): string {
  const [mantissa, exp] = val.toExponential(3).split('e');
  return `${mantissa} \\times 10^{${Number(exp)}}`;
}

// ---------------------------------------------------------------------------
// AHP Matrix Explanations (Level 1 & Level 2)
// ---------------------------------------------------------------------------

export function explainAhpNormCell(
  result: AhpMatrixResult,
  rowIdx: number,
  colIdx: number,
  labels: string[]
): CellExplanation {
  const rowLabel = labels[rowIdx] ?? `Row ${rowIdx + 1}`;
  const colLabel = labels[colIdx] ?? `Col ${colIdx + 1}`;
  const aVal = result.pairwiseMatrix[rowIdx]?.[colIdx] ?? 0;
  const colSum = result.columnSums[colIdx] ?? 0;
  const normVal = result.normalizedMatrix[rowIdx]?.[colIdx] ?? 0;

  return {
    title: `AHP Normalized Cell — Norm_A(${rowLabel}, ${colLabel})`,
    formula: 'Norm_A(i,j) = A(i,j) / Σ_k A(k,j)',
    formulaLatex: `\\text{Norm\\_A}(i,j) = \\frac{A(i,j)}{\\sum_{k=1}^{n} A(k,j)}`,
    substitution: `${fmt4(aVal)} / ${fmt4(colSum)} = ${fmt4(normVal)}`,
    substitutionLatex: `\\frac{${fmt4(aVal)}}{${fmt4(colSum)}} = ${fmt4(normVal)}`,
    result: fmt4(normVal),
    note: `Divides the pairwise entry A(${rowIdx + 1},${colIdx + 1}) by column ${colIdx + 1}'s total sum (${fmt4(colSum)}).`,
  };
}

export function explainAhpPriorityCell(
  result: AhpMatrixResult,
  rowIdx: number,
  labels: string[]
): CellExplanation {
  const rowLabel = labels[rowIdx] ?? `Row ${rowIdx + 1}`;
  const row = result.normalizedMatrix[rowIdx] ?? [];
  const n = row.length;
  const priority = result.priorityVector[rowIdx] ?? 0;
  const terms = row.map((v) => fmt4(v)).join(' + ');

  return {
    title: `AHP Priority Vector — X(${rowLabel})`,
    formula: 'X(i) = (1 / n) · Σ_{j=1..n} Norm_A(i,j)',
    formulaLatex: `X_i = \\frac{1}{n} \\sum_{j=1}^{n} \\text{Norm\\_A}(i,j)`,
    substitution: `(${terms}) / ${n} = ${fmt4(priority)}`,
    substitutionLatex: `\\frac{${terms}}{${n}} = ${fmt4(priority)}`,
    result: fmt4(priority),
    note: `Row average across all ${n} normalized columns (${(priority * 100).toFixed(2)}% weight).`,
  };
}

export function explainAhpWeightedSumCell(
  result: AhpMatrixResult,
  rowIdx: number,
  labels: string[]
): CellExplanation {
  const rowLabel = labels[rowIdx] ?? `Row ${rowIdx + 1}`;
  const row = result.pairwiseMatrix[rowIdx] ?? [];
  const ax = result.weightedSumVector[rowIdx] ?? 0;
  const terms = row
    .map((aVal, j) => `(${fmt4(aVal)} × ${fmt4(result.priorityVector[j] ?? 0)})`)
    .join(' + ');
  const latexTerms = row
    .map((aVal, j) => `(${fmt4(aVal)} \\times ${fmt4(result.priorityVector[j] ?? 0)})`)
    .join(' + ');

  return {
    title: `AHP Weighted Sum Vector — (Ax) for ${rowLabel}`,
    formula: '(Ax)_i = Σ_{j=1..n} A(i,j) · X(j)',
    formulaLatex: `(Ax)_i = \\sum_{j=1}^{n} A(i,j) \\cdot X_j`,
    substitution: `${terms} = ${fmt4(ax)}`,
    substitutionLatex: `${latexTerms} = ${fmt4(ax)}`,
    result: fmt4(ax),
    note: 'Multiplies the original pairwise row by the priority vector X to test consistency (Ax = λmax·X).',
  };
}

export function explainAhpConsistencyRatioCell(
  result: AhpMatrixResult,
  rowIdx: number,
  labels: string[]
): CellExplanation {
  const rowLabel = labels[rowIdx] ?? `Row ${rowIdx + 1}`;
  const ax = result.weightedSumVector[rowIdx] ?? 0;
  const x = result.priorityVector[rowIdx] ?? 0;
  const ratio = result.consistencyVector[rowIdx] ?? 0;

  return {
    title: `AHP Eigenvalue Estimate — (Ax / X) for ${rowLabel}`,
    formula: 'λ_i = (Ax)_i / X(i)',
    formulaLatex: `\\lambda_i = \\frac{(Ax)_i}{X_i}`,
    substitution: `${fmt4(ax)} / ${fmt4(x)} = ${fmt4(ratio)}`,
    substitutionLatex: `\\frac{${fmt4(ax)}}{${fmt4(x)}} = ${fmt4(ratio)}`,
    result: fmt4(ratio),
    note: `Average of all λ_i values gives λmax = ${fmt4(result.lambdaMax)} (used in CI = (λmax − n) / (n − 1)).`,
  };
}

export function explainAhpGlobalSubWeight(
  parentLabel: string,
  subLabel: string,
  parentWeight: number,
  localWeight: number,
  globalWeight: number
): CellExplanation {
  return {
    title: `AHP Global Sub-Criterion Weight — ${subLabel}`,
    formula: 'w_global(sub) = W_parent × W_local(sub)',
    formulaLatex: `w_{\\text{global}} = W_{\\text{parent}} \\times W_{\\text{local}}`,
    substitution: `${fmt4(parentWeight)} × ${fmt4(localWeight)} = ${fmt4(globalWeight)}`,
    substitutionLatex: `${fmt4(parentWeight)} \\times ${fmt4(localWeight)} = ${fmt4(globalWeight)}`,
    result: fmt4(globalWeight),
    note: `Multiplies parent ${parentLabel} weight (${(parentWeight * 100).toFixed(1)}%) by local weight (${(localWeight * 100).toFixed(1)}%).`,
  };
}

// ---------------------------------------------------------------------------
// Full AHP Alternative Synthesis Explanations
// ---------------------------------------------------------------------------

export function explainAhpAltPriorityCell(
  alternatives: KosAlternative[],
  leafCriteria: LeafCriterion[],
  priorityMatrix: number[][],
  rowIdx: number,
  colIdx: number
): CellExplanation {
  const alt = alternatives[rowIdx];
  const leaf = leafCriteria[colIdx];
  const pVal = priorityMatrix[rowIdx]?.[colIdx] ?? 0;
  const raw = alt?.values[leaf.id] ?? 0;

  if (leaf.type === 'benefit') {
    const colVals = alternatives.map((a) => Math.max(0, a.values[leaf.id] ?? 0));
    const sum = colVals.reduce((acc, v) => acc + v, 0);
    if (sum === 0) {
      return {
        title: `AHP Priority — P(${alt.code}, ${leaf.code} ${leaf.name})`,
        formula: 'p_ij = 1 / m   (all Benefit values are 0)',
        formulaLatex: `p_{ij} = \\frac{1}{m}`,
        substitution: `1 / ${alternatives.length} = ${fmt4(pVal)}`,
        substitutionLatex: `\\frac{1}{${alternatives.length}} = ${fmt4(pVal)}`,
        result: fmt4(pVal),
        note: 'When all alternatives have 0 for a Benefit criterion, AHP assigns equal priority 1/m.',
      };
    }
    return {
      title: `AHP Priority — P(${alt.code}, ${leaf.code} ${leaf.name})`,
      formula: 'p_ij = x_ij / Σ_k x_kj   (Benefit criterion)',
      formulaLatex: `p_{ij} = \\frac{x_{ij}}{\\sum_{k=1}^{m} x_{kj}}`,
      substitution: `${fmtRaw(raw, leaf)} / ${fmtRaw(sum, leaf)} = ${fmt4(pVal)}`,
      substitutionLatex: `\\frac{${fmtRawLatex(raw, leaf)}}{${fmtRawLatex(sum, leaf)}} = ${fmt4(pVal)}`,
      result: fmt4(pVal),
      note: `Direct column-sum normalization (IDSS 09 Slide 20): higher ${leaf.name} earns higher priority.`,
    };
  }

  const invVal = raw > 0 ? 1 / raw : 0;
  const invSum = alternatives.reduce((acc, a) => {
    const v = a.values[leaf.id] ?? 0;
    return acc + (v > 0 ? 1 / v : 0);
  }, 0);

  return {
    title: `AHP Priority — P(${alt.code}, ${leaf.code} ${leaf.name})`,
    formula: 'p_ij = (1 / x_ij) / Σ_k (1 / x_kj)   (Cost criterion)',
    formulaLatex: `p_{ij} = \\frac{1 / x_{ij}}{\\sum_{k=1}^{m} (1 / x_{kj})}`,
    substitution: `(1 / ${fmtRaw(raw, leaf)}) / ${invSum.toExponential(4)} = ${invVal.toExponential(4)} / ${invSum.toExponential(4)} = ${fmt4(pVal)}`,
    substitutionLatex: `\\frac{1 / ${fmtRawLatex(raw, leaf)}}{${fmtExpLatex(invSum)}} = \\frac{${fmtExpLatex(invVal)}}{${fmtExpLatex(invSum)}} = ${fmt4(pVal)}`,
    result: fmt4(pVal),
    note: `Inverse column-sum normalization: lower ${leaf.name} (${fmtRaw(raw, leaf)} ${leaf.unit}) earns higher priority.`,
  };
}

export function explainAhpFinalScoreCell(
  alt: KosAlternative,
  leafCriteria: LeafCriterion[],
  priorityRow: number[],
  globalWeights: Record<string, number>,
  finalScore: number
): CellExplanation {
  const terms = leafCriteria
    .map((leaf, j) => {
      const p = priorityRow[j] ?? 0;
      const w = globalWeights[leaf.id] ?? 0;
      return `(${fmt4(p)} × ${fmt4(w)})`;
    })
    .join(' + ');
  const latexTerms = leafCriteria
    .map((leaf, j) => {
      const p = priorityRow[j] ?? 0;
      const w = globalWeights[leaf.id] ?? 0;
      return `(${fmt4(p)} \\times ${fmt4(w)})`;
    })
    .join(' + ');

  return {
    title: `AHP Global Score — ${alt.code} ${alt.name}`,
    formula: 'AHP_i = Σ_{j=1..L} p_ij · w_global,j',
    formulaLatex: `\\text{AHP}_i = \\sum_{j=1}^{L} p_{ij} \\cdot w_{\\text{global},j}`,
    substitution: `${terms} = ${fmt4(finalScore)}`,
    substitutionLatex: `${latexTerms} = ${fmt4(finalScore)}`,
    result: fmt4(finalScore),
    note: 'Matrix multiplication of alternative priorities by global leaf weights (all alternatives sum to 1.0000).',
  };
}

// ---------------------------------------------------------------------------
// TOPSIS Step 1–5 Explanations (IDSS 08 Slides 15–20)
// ---------------------------------------------------------------------------

export function explainTopsisColumnNorm(
  alternatives: KosAlternative[],
  leafCriteria: LeafCriterion[],
  topsis: TopsisResult,
  colIdx: number
): CellExplanation {
  const leaf = leafCriteria[colIdx];
  const norm = topsis.columnNorms[colIdx] ?? 0;
  const terms = alternatives
    .map((a) => `${fmtRaw(a.values[leaf.id] ?? 0, leaf)}²`)
    .join(' + ');
  const latexTerms = alternatives
    .map((a) => `${fmtRawLatex(a.values[leaf.id] ?? 0, leaf)}^{2}`)
    .join(' + ');

  return {
    title: `TOPSIS Euclidean Column Norm — ${leaf.code} ${leaf.name}`,
    formula: 'Norm_j = √( Σ_{i=1..m} x_ij² )',
    formulaLatex: `\\text{Norm}_j = \\sqrt{\\sum_{i=1}^{m} x_{ij}^2}`,
    substitution: `√( ${terms} ) = ${fmt4(norm)}`,
    substitutionLatex: `\\sqrt{${latexTerms}} = ${fmt4(norm)}`,
    result: fmt4(norm),
    note: 'Denominator used in Step 1 vector normalization so all criteria become unit-free.',
  };
}

export function explainTopsisNormalizedCell(
  alternatives: KosAlternative[],
  leafCriteria: LeafCriterion[],
  topsis: TopsisResult,
  rowIdx: number,
  colIdx: number
): CellExplanation {
  const alt = alternatives[rowIdx];
  const leaf = leafCriteria[colIdx];
  const x = topsis.decisionMatrix[rowIdx]?.[colIdx] ?? 0;
  const norm = topsis.columnNorms[colIdx] ?? 0;
  const r = topsis.normalizedMatrix[rowIdx]?.[colIdx] ?? 0;

  return {
    title: `TOPSIS Vector Normalization — R(${alt.code}, ${leaf.code} ${leaf.name})`,
    formula: 'r_ij = x_ij / √( Σ_k x_kj² )',
    formulaLatex: `r_{ij} = \\frac{x_{ij}}{\\sqrt{\\sum_{k=1}^{m} x_{kj}^2}}`,
    substitution:
      norm > 0
        ? `${fmtRaw(x, leaf)} / ${fmt4(norm)} = ${fmt4(r)}`
        : 'Column norm is 0 → r_ij = 0.0000',
    substitutionLatex:
      norm > 0
        ? `\\frac{${fmtRawLatex(x, leaf)}}{${fmt4(norm)}} = ${fmt4(r)}`
        : `\\text{Norm}_j = 0 \\implies r_{ij} = 0.0000`,
    result: fmt4(r),
    note: 'TOPSIS uses the same Euclidean vector normalization for both Benefit and Cost criteria (IDSS 08 Slide 15).',
  };
}

export function explainTopsisWeightedCell(
  alternatives: KosAlternative[],
  leafCriteria: LeafCriterion[],
  topsis: TopsisResult,
  weights: Record<string, number>,
  rowIdx: number,
  colIdx: number
): CellExplanation {
  const alt = alternatives[rowIdx];
  const leaf = leafCriteria[colIdx];
  const w = weights[leaf.id] ?? 0;
  const r = topsis.normalizedMatrix[rowIdx]?.[colIdx] ?? 0;
  const y = topsis.weightedMatrix[rowIdx]?.[colIdx] ?? 0;

  return {
    title: `TOPSIS Weighted Matrix — Y(${alt.code}, ${leaf.code} ${leaf.name})`,
    formula: 'y_ij = w_j · r_ij',
    formulaLatex: `y_{ij} = w_j \\cdot r_{ij}`,
    substitution: `${fmt4(w)} × ${fmt4(r)} = ${fmt4(y)}`,
    substitutionLatex: `${fmt4(w)} \\times ${fmt4(r)} = ${fmt4(y)}`,
    result: fmt4(y),
    note: `Multiplies global AHP weight w(${leaf.code}) = ${(w * 100).toFixed(2)}% by normalized value r_ij.`,
  };
}

export function explainTopsisIdealCell(
  leafCriteria: LeafCriterion[],
  topsis: TopsisResult,
  kind: 'positive' | 'negative',
  colIdx: number
): CellExplanation {
  const leaf = leafCriteria[colIdx];
  const colVals = topsis.weightedMatrix.map((row) => row[colIdx] ?? 0);
  const val = kind === 'positive' ? topsis.idealPositive[colIdx] : topsis.idealNegative[colIdx];
  const isBenefit = leaf.type === 'benefit';
  const op =
    (kind === 'positive' && isBenefit) || (kind === 'negative' && !isBenefit) ? 'max' : 'min';
  const sym = kind === 'positive' ? 'y_j⁺' : 'y_j⁻';
  const symLatex = kind === 'positive' ? 'y_j^+' : 'y_j^-';

  return {
    title: `TOPSIS ${kind === 'positive' ? 'Positive Ideal (A⁺)' : 'Negative Ideal (A⁻)'} — ${leaf.code} ${leaf.name}`,
    formula: `${sym} = ${op}_i( y_ij )   (${isBenefit ? 'Benefit' : 'Cost'} criterion)`,
    formulaLatex: `${symLatex} = \\${op}_{i}\\,(y_{ij})`,
    substitution: `${op}( ${colVals.map((v) => fmt4(v)).join('; ')} ) = ${fmt4(val)}`,
    substitutionLatex: `\\${op}\\{${colVals.map((v) => fmt4(v)).join(',\\; ')}\\} = ${fmt4(val)}`,
    result: fmt4(val),
    note: isBenefit
      ? 'For Benefit criteria, A⁺ takes max(y) and A⁻ takes min(y).'
      : 'For Cost criteria, A⁺ takes min(y) and A⁻ takes max(y).',
  };
}

export function explainTopsisDistanceCell(
  alt: KosAlternative,
  leafCriteria: LeafCriterion[],
  topsis: TopsisResult,
  altOrigIdx: number,
  kind: 'positive' | 'negative'
): CellExplanation {
  const row = topsis.weightedMatrix[altOrigIdx] ?? [];
  const ideal = kind === 'positive' ? topsis.idealPositive : topsis.idealNegative;
  const dist =
    kind === 'positive' ? topsis.distancePositive[altOrigIdx] : topsis.distanceNegative[altOrigIdx];

  const terms = leafCriteria
    .map((_, j) => {
      const a = kind === 'positive' ? ideal[j] : row[j];
      const b = kind === 'positive' ? row[j] : ideal[j];
      return `(${fmt4(a)} − ${fmt4(b)})²`;
    })
    .join(' + ');

  const latexTerms = leafCriteria
    .map((_, j) => {
      const a = kind === 'positive' ? ideal[j] : row[j];
      const b = kind === 'positive' ? row[j] : ideal[j];
      return `(${fmt4(a)} - ${fmt4(b)})^{2}`;
    })
    .join(' + ');

  return {
    title: `TOPSIS ${kind === 'positive' ? 'Distance to Positive Ideal (Dᵢ⁺)' : 'Distance to Negative Ideal (Dᵢ⁻)'} — ${alt.code} ${alt.name}`,
    formula:
      kind === 'positive'
        ? 'D_i⁺ = √( Σ_{j=1..L} (y_j⁺ − y_ij)² )'
        : 'D_i⁻ = √( Σ_{j=1..L} (y_ij − y_j⁻)² )',
    formulaLatex:
      kind === 'positive'
        ? `D_i^+ = \\sqrt{\\sum_{j=1}^{L} (y_j^+ - y_{ij})^2}`
        : `D_i^- = \\sqrt{\\sum_{j=1}^{L} (y_{ij} - y_j^-)^2}`,
    substitution: `√( ${terms} ) = ${fmt4(dist)}`,
    substitutionLatex: `\\sqrt{${latexTerms}} = ${fmt4(dist)}`,
    result: fmt4(dist),
    note:
      kind === 'positive'
        ? 'Smaller Dᵢ⁺ means the kos is closer to the Positive Ideal Solution A⁺.'
        : 'Larger Dᵢ⁻ means the kos is farther from the Negative Ideal Solution A⁻.',
  };
}

export function explainTopsisPreferenceCell(
  alt: KosAlternative,
  dPos: number,
  dNeg: number,
  score: number
): CellExplanation {
  const denom = dNeg + dPos;
  return {
    title: `TOPSIS Preference Score — V(${alt.code} ${alt.name})`,
    formula: 'V_i = D_i⁻ / (D_i⁻ + D_i⁺)',
    formulaLatex: `V_i = \\frac{D_i^-}{D_i^- + D_i^+}`,
    substitution:
      denom > 0
        ? `${fmt4(dNeg)} / (${fmt4(dNeg)} + ${fmt4(dPos)}) = ${fmt4(dNeg)} / ${fmt4(denom)} = ${fmt4(score)}`
        : 'Dᵢ⁻ + Dᵢ⁺ = 0 (all alternatives identical) → V_i = 0.5000',
    substitutionLatex:
      denom > 0
        ? `\\frac{${fmt4(dNeg)}}{${fmt4(dNeg)} + ${fmt4(dPos)}} = \\frac{${fmt4(dNeg)}}{${fmt4(denom)}} = ${fmt4(score)}`
        : `D_i^- + D_i^+ = 0 \\implies V_i = 0.5000`,
    result: fmt4(score),
    note: 'Ranges in [0, 1]; higher Vᵢ indicates higher relative closeness to the ideal kos (IDSS 08 Slide 20).',
  };
}

// ---------------------------------------------------------------------------
// SAW Explanations (IDSS 07 & 08 Slides 11–12)
// ---------------------------------------------------------------------------

export function explainSawExtremeCell(
  leafCriteria: LeafCriterion[],
  saw: SawResult,
  colIdx: number
): CellExplanation {
  const leaf = leafCriteria[colIdx];
  const colVals = saw.decisionMatrix.map((row) => row[colIdx] ?? 0);
  const ext = saw.columnExtremes[colIdx] ?? 0;
  const op = leaf.type === 'benefit' ? 'max' : 'min';

  return {
    title: `SAW Reference Extreme — ${leaf.code} ${leaf.name}`,
    formula: `${op}_k( x_kj )   (${leaf.type === 'benefit' ? 'Benefit' : 'Cost'} criterion)`,
    formulaLatex: `\\${op}_{k}\\,(x_{kj})`,
    substitution: `${op}( ${colVals.map((v) => fmtRaw(v, leaf)).join('; ')} ) = ${fmtRaw(ext, leaf)}`,
    substitutionLatex: `\\${op}\\{${colVals.map((v) => fmtRawLatex(v, leaf)).join(',\\; ')}\\} = ${fmtRawLatex(ext, leaf)}`,
    result: fmtRaw(ext, leaf),
    note:
      leaf.type === 'benefit'
        ? 'Benefit normalization divides each value by the column maximum.'
        : 'Cost normalization divides the column minimum by each value.',
  };
}

export function explainSawNormalizedCell(
  alternatives: KosAlternative[],
  leafCriteria: LeafCriterion[],
  saw: SawResult,
  rowIdx: number,
  colIdx: number
): CellExplanation {
  const alt = alternatives[rowIdx];
  const leaf = leafCriteria[colIdx];
  const x = saw.decisionMatrix[rowIdx]?.[colIdx] ?? 0;
  const ext = saw.columnExtremes[colIdx] ?? 0;
  const r = saw.normalizedMatrix[rowIdx]?.[colIdx] ?? 0;

  if (leaf.type === 'benefit') {
    return {
      title: `SAW Linear Normalization — R(${alt.code}, ${leaf.code} ${leaf.name})`,
      formula: 'r_ij = x_ij / max_k( x_kj )   (Benefit criterion)',
      formulaLatex: `r_{ij} = \\frac{x_{ij}}{\\max_k x_{kj}}`,
      substitution:
        ext > 0
          ? `${fmtRaw(x, leaf)} / ${fmtRaw(ext, leaf)} = ${fmt4(r)}`
          : 'Column max is 0 → r_ij = 0.0000',
      substitutionLatex:
        ext > 0
          ? `\\frac{${fmtRawLatex(x, leaf)}}{${fmtRawLatex(ext, leaf)}} = ${fmt4(r)}`
          : `\\max_k x_{kj} = 0 \\implies r_{ij} = 0.0000`,
      result: fmt4(r),
      note: 'Best alternative on this Benefit criterion receives 1.0000.',
    };
  }

  return {
    title: `SAW Linear Normalization — R(${alt.code}, ${leaf.code} ${leaf.name})`,
    formula: 'r_ij = min_k( x_kj ) / x_ij   (Cost criterion)',
    formulaLatex: `r_{ij} = \\frac{\\min_k x_{kj}}{x_{ij}}`,
    substitution: `${fmtRaw(ext, leaf)} / ${fmtRaw(x, leaf)} = ${fmt4(r)}`,
    substitutionLatex: `\\frac{${fmtRawLatex(ext, leaf)}}{${fmtRawLatex(x, leaf)}} = ${fmt4(r)}`,
    result: fmt4(r),
    note: 'Lowest-cost alternative on this Cost criterion receives 1.0000.',
  };
}

export function explainSawWeightedCell(
  alternatives: KosAlternative[],
  leafCriteria: LeafCriterion[],
  saw: SawResult,
  weights: Record<string, number>,
  rowIdx: number,
  colIdx: number
): CellExplanation {
  const alt = alternatives[rowIdx];
  const leaf = leafCriteria[colIdx];
  const w = weights[leaf.id] ?? 0;
  const r = saw.normalizedMatrix[rowIdx]?.[colIdx] ?? 0;
  const contrib = saw.weightedMatrix[rowIdx]?.[colIdx] ?? 0;

  return {
    title: `SAW Weighted Contribution — (${alt.code}, ${leaf.code} ${leaf.name})`,
    formula: 'c_ij = w_j · r_ij',
    formulaLatex: `c_{ij} = w_j \\cdot r_{ij}`,
    substitution: `${fmt4(w)} × ${fmt4(r)} = ${fmt4(contrib)}`,
    substitutionLatex: `${fmt4(w)} \\times ${fmt4(r)} = ${fmt4(contrib)}`,
    result: fmt4(contrib),
    note: `Contribution of ${leaf.name} (${(w * 100).toFixed(2)}% global weight) to ${alt.code}'s total SAW score.`,
  };
}

export function explainSawFinalScoreCell(
  alt: KosAlternative,
  leafCriteria: LeafCriterion[],
  saw: SawResult,
  altOrigIdx: number,
  finalScore: number
): CellExplanation {
  const row = saw.weightedMatrix[altOrigIdx] ?? [];
  const terms = leafCriteria.map((_, j) => fmt4(row[j] ?? 0)).join(' + ');

  return {
    title: `SAW Total Preference Score — S(${alt.code} ${alt.name})`,
    formula: 'S_i = Σ_{j=1..L} (w_j · r_ij)',
    formulaLatex: `S_i = \\sum_{j=1}^{L} w_j \\cdot r_{ij}`,
    substitution: `${terms} = ${fmt4(finalScore)}`,
    substitutionLatex: `${terms} = ${fmt4(finalScore)}`,
    result: fmt4(finalScore),
    note: 'Sum of all weighted normalized criterion contributions; highest Sᵢ wins (IDSS 07/08 Slide 12).',
  };
}
