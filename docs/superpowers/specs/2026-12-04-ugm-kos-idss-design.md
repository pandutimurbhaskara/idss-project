# Design Specification: UGM Student Accommodation IDSS (AHP + TOPSIS + SAW)

**Date:** 2026-12-04  
**Course Reference:** Intelligent Decision Support Systems (IDSS), DCSE Universitas Gadjah Mada — Dr. Sri Mulyana, M.Kom (`IDSS_UAS_Combined_A4_2up.pdf`)  
**Workspace:** `/Users/pandu/coolyeah/IDSS/project`

---

## 1. Purpose & Success Criteria

Build a frontend-only web **Simple Decision Support System (SPK/DSS)** that helps Universitas Gadjah Mada (UGM) students evaluate and rank student accommodations (*kos*) near campus using **three integrated Multi-Criteria Decision Making (MCDM) methods**:

1. **AHP (Analytic Hierarchy Process)** — Multi-level criterion weighting with Saaty 1–9 pairwise comparisons, Consistency Ratio ($CR \le 0.10$), Hierarchical Consistency ($CRH_2 \le 0.10$), and full AHP alternative ranking.
2. **TOPSIS (Technique for Order Preference by Similarity to Ideal Solution)** — 5-step vector normalization and Euclidean distance to positive/negative ideal solutions using the AHP global weights.
3. **SAW (Simple Additive Weighting)** — Benefit/Cost linear normalization and weighted summation using the same AHP global weights.

### Success Criteria
- **Academic Accuracy:** Every intermediate matrix and final score matches Dr. Sri Mulyana's IDSS formulas and passes automated unit tests reproducing the worked slide examples (IDSS 08 DIY Warehouse TOPSIS and IDSS 09 Motor Matic 1-level & multi-level AHP).
- **Real-World UGM Usability:** Ships with 8 realistic UGM-area *kos* options (Pogung, Sendowo, Sekip, Klebengan, Jakal, Karangmalang, Blimbingsari, Gejayan), including structured walking-radius (~500m) public facility counts (bus stops, health facilities, masjid, restaurants/warung), full CRUD, and 3 pre-verified consistent AHP presets.
- **Transparency & Demo Readiness:** Works 100% offline in the browser with `localStorage` persistence, JSON import/export, step-by-step calculation views, side-by-side method comparison charts, What-If weight sensitivity analysis, and a print-friendly report view.

---

## 2. Domain Model & Pre-Seeded UGM Dataset

### 2.1 Criteria Hierarchy (6 Level-1 Criteria → 9 Leaf Criteria)

| Code | Name | Type | Unit / Scale | Level |
| :--- | :--- | :--- | :--- | :--- |
| `C1` | Monthly Rent | **Cost** | IDR / month (`> 0`) | Level 1 (Leaf) |
| `C2` | Distance to UGM | **Cost** | km from Bulaksumur (`> 0`) | Level 1 (Leaf) |
| `C3` | Room Size | **Benefit** | m² (`≥ 0`) | Level 1 (Leaf) |
| `C4` | Room & Building Facilities | **Benefit** | 1–10 rating | Level 1 (Leaf) |
| `C5` | Security & Environment | **Benefit** | 1–10 rating | Level 1 (Leaf) |
| `C6` | Nearby Public Facilities | **Benefit** | Parent criterion (500m walking radius) | Level 1 (Parent) |
| `C6.1` | Bus Stops | **Benefit** | Count within 500m (`≥ 0`) | Level 2 (Leaf under `C6`) |
| `C6.2` | Health Facilities | **Benefit** | Count within 500m (`≥ 0`) | Level 2 (Leaf under `C6`) |
| `C6.3` | Masjid Nearby | **Benefit** | Count within 500m (`≥ 0`) | Level 2 (Leaf under `C6`) |
| `C6.4` | Restaurants & Warung | **Benefit** | Count within 500m (`≥ 0`) | Level 2 (Leaf under `C6`) |

- **Extensibility:** Users can add, rename, edit, or delete Level-1 criteria (supported range: 2–10) and Level-2 sub-criteria under `C6` (supported range: 2–8). Adding a criterion initializes its new pairwise comparisons to `1` (equal importance) and initializes alternative values to sensible defaults.

### 2.2 Pre-Seeded UGM *Kos* Alternatives (8 Defaults)

Each alternative stores display metadata (`id`, `code`, `name`, `area`, `genderType`: `'Putra' | 'Putri' | 'Campur'`, `notes`, `enabled`) and a `values: Record<string, number>` map keyed by leaf criterion ID:

| Code | Name | Area | Rent (IDR) | Dist (km) | Room (m²) | Fac (1–10) | Sec (1–10) | Bus | Health | Masjid | Warung |
| :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `A1` | Pondok Mahasiswa Sekip | Sekip | 1,150,000 | 0.35 | 10 | 6.5 | 7.5 | 3 | 4 | 3 | 12 |
| `A2` | Kos Pogung Baru Residence | Pogung | 1,350,000 | 0.60 | 12 | 8.0 | 8.0 | 2 | 3 | 4 | 18 |
| `A3` | Wisma Sendowo Asri | Sendowo | 1,650,000 | 0.50 | 14 | 8.5 | 9.0 | 2 | 5 | 3 | 14 |
| `A4` | Kos Eksklusif Jakal KM 5.5 | Jl. Kaliurang | 2,250,000 | 1.80 | 18 | 9.5 | 9.5 | 4 | 4 | 2 | 20 |
| `A5` | Kos Griya Klebengan | Klebengan | 950,000 | 0.80 | 11 | 6.0 | 7.0 | 2 | 2 | 3 | 15 |
| `A6` | Kos Karangmalang Smart | Karangmalang | 1,250,000 | 1.20 | 14 | 7.8 | 8.2 | 3 | 3 | 3 | 16 |
| `A7` | Kos Hemat Blimbingsari | Blimbingsari | 750,000 | 1.10 | 9 | 5.0 | 6.5 | 1 | 2 | 2 | 10 |
| `A8` | Paviliun Gejayan Garden | Gejayan | 1,850,000 | 2.50 | 20 | 9.0 | 8.5 | 4 | 3 | 2 | 22 |

### 2.3 Pre-Verified AHP Presets (All $CR_1, CR_2, CRH_2 < 0.05$)
1. **Balanced Student** — Moderate priority on Rent & Distance, steady weight on Facilities, Security, and Public Facilities.
2. **Budget Saver** — Strong priority on Monthly Rent (`C1`), followed by Distance (`C2`) and Warung (`C6.4`).
3. **Proximity & Comfort** — Strong priority on Distance to UGM (`C2`), Facilities (`C4`), Security (`C5`), and Health/Bus Stop access.

---

## 3. Mathematical Engine Specifications

All calculation modules live in `src/engine/` as pure TypeScript functions with zero React dependencies. Full IEEE-754 floating-point precision is retained internally; tables format to 4 decimal places (or currency/unit formatting for raw $X$).

### 3.1 AHP Engine (`src/engine/ahp.ts`) — *IDSS 09*

#### Pairwise Matrix Construction
- Given $n$ items and upper-triangle comparisons $a_{ij} \in \{1/9, 1/8, \dots, 1/2, 1, 2, \dots, 9\}$ ($i < j$):
  - $A_{ii} = 1$, $A_{ij} = a_{ij}$, $A_{ji} = 1 / a_{ij}$.

#### Normalization & Priority Vector
- Column sums: $S_j = \sum_{i=1}^{n} A_{ij}$
- Normalized matrix: $\text{Norm\_A}_{ij} = \frac{A_{ij}}{S_j}$
- Priority vector (Eigenvector approximation): $X_i = \frac{1}{n} \sum_{j=1}^{n} \text{Norm\_A}_{ij}$

#### Consistency Check
- Weighted sum vector: $(Ax)_i = \sum_{j=1}^{n} A_{ij} X_j$
- $\lambda_{\max} = \frac{1}{n} \sum_{i=1}^{n} \frac{(Ax)_i}{X_i}$
- $CI = \begin{cases} 0 & \text{if } n \le 2 \\ \frac{\lambda_{\max} - n}{n - 1} & \text{if } n > 2 \end{cases}$
- Random Index ($RI_n$) lookup (Saaty standard table, $n=1\dots15$):
  `[0, 0, 0.58, 0.90, 1.12, 1.24, 1.32, 1.41, 1.45, 1.49, 1.51, 1.48, 1.56, 1.57, 1.59]`
- $CR = \begin{cases} 0 & \text{if } RI_n = 0 \\ \frac{CI}{RI_n} & \text{if } RI_n > 0 \end{cases}$
- Consistent when $CR \le 0.10$.
- **Inconsistency Diagnostic:** For every upper-triangle pair $(i, j)$, compute ratio deviation $E_{ij} = \max\left(\frac{A_{ij}}{X_i/X_j}, \frac{X_i/X_j}{A_{ij}}\right)$. Report the pair with maximum $E_{ij}$ alongside the nearest Saaty scale value to $X_i / X_j$ as a suggested adjustment.

#### Multi-Level Global Weights & Hierarchical Consistency (*IDSS 09 Slides 26–29*)
- For each Level-1 criterion $c$ with local weight $W_{L1, c}$:
  - If $c$ has no sub-criteria: leaf global weight $w_{\text{global}}(c) = W_{L1, c}$; $CR_{2, c} = 0$, $RI_{2, c} = 0$.
  - If $c$ has sub-criteria $s_1, \dots, s_k$ with local weights $W_{L2, s}$: leaf global weight $w_{\text{global}}(s) = W_{L1, c} \cdot W_{L2, s}$; $CR_{2, c}$ and $RI_{2, c}$ come from $c$'s Level-2 AHP calculation.
- Hierarchical Consistency (exact Slide 28–29 equations):
  $$CIH_2 = CR_1 + \sum_{c} W_{L1, c} \cdot CR_{2, c}, \qquad RIH_2 = RI_1 + \sum_{c} W_{L1, c} \cdot RI_{2, c}, \qquad CRH_2 = \frac{CIH_2}{RIH_2}$$
  Consistent when $CRH_2 \le 0.10$ (if $RIH_2 = 0$, $CRH_2 = 0$).

#### Full AHP Alternative Ranking (*IDSS 09 Slides 20–21 & 36*)
For $m$ enabled alternatives and $L$ leaf criteria:
- **Benefit leaf $j$:** Let $S_j = \sum_{i=1}^m x_{ij}$. If $S_j > 0$, $p_{ij} = x_{ij} / S_j$; else $p_{ij} = 1/m$.
- **Cost leaf $j$:** Inverse normalization (all Cost inputs strictly $> 0$): let $u_{ij} = 1 / x_{ij}$ and $S_j = \sum_{i=1}^m u_{ij}$, then $p_{ij} = u_{ij} / S_j$.
- **Final AHP Score:** $\text{AHP}_i = \sum_{j=1}^L p_{ij} \cdot w_{\text{global}, j}$ (sums to $1.00$; descending rank).

---

### 3.2 TOPSIS Engine (`src/engine/topsis.ts`) — *IDSS 08 Slides 14–20*

Using enabled alternatives ($m \ge 2$) and leaf weights $w_j = w_{\text{global}, j}$:
1. **Column Euclidean Norms & Normalized Matrix ($R$):**
   $$d_j = \sqrt{\sum_{i=1}^m x_{ij}^2}, \qquad r_{ij} = \begin{cases} x_{ij} / d_j & \text{if } d_j > 0 \\ 0 & \text{if } d_j = 0 \end{cases}$$
2. **Weighted Normalized Matrix ($Y$):** $y_{ij} = w_j \cdot r_{ij}$.
3. **Ideal Solutions ($A^+, A^-$):**
   - Benefit: $y_j^+ = \max_i y_{ij}$, $y_j^- = \min_i y_{ij}$
   - Cost: $y_j^+ = \min_i y_{ij}$, $y_j^- = \max_i y_{ij}$
4. **Euclidean Distances ($D_i^+, D_i^-$):**
   $$D_i^+ = \sqrt{\sum_{j=1}^L (y_j^+ - y_{ij})^2}, \qquad D_i^- = \sqrt{\sum_{j=1}^L (y_{ij} - y_j^-)^2}$$
5. **Relative Closeness / Preference ($V_i$):**
   $$V_i = \begin{cases} \frac{D_i^-}{D_i^- + D_i^+} & \text{if } D_i^- + D_i^+ > 0 \\ 0.5 & \text{otherwise (all alternatives identical)} \end{cases}$$
   Ranked descending ($0 \le V_i \le 1$).

---

### 3.3 SAW Engine (`src/engine/saw.ts`) — *IDSS 07/08 Slides 11–12*

Using enabled alternatives ($m \ge 2$) and leaf weights $w_j = w_{\text{global}, j}$:
1. **Linear Normalization ($R$):**
   - Benefit: $r_{ij} = \max_k x_{kj} > 0 ? \frac{x_{ij}}{\max_k x_{kj}} : 0$
   - Cost: $r_{ij} = \frac{\min_k x_{kj}}{x_{ij}}$ (Cost inputs strictly $> 0$)
2. **Weighted Sum Preference ($S_i$):**
   $$S_i = \sum_{j=1}^L w_j \cdot r_{ij}$$
   Ranked descending ($0 \le S_i \le 1$).

---

### 3.4 Comparison & Sensitivity Engine (`src/engine/comparison.ts`)

- **Ranking & Tie Handling:** Competition ranking for display (`1, 2, 3...`), with mid-ranks (`average rank`) used when computing rank correlation.
- **Spearman Rank Correlation ($\rho$):** Computed via exact Pearson correlation over rank vectors for each method pair (`AHP–TOPSIS`, `AHP–SAW`, `TOPSIS–SAW`), safely handling ties and constant vectors.
- **Consensus Detection:** Reports whether all 3 methods agree on Rank #1 (Full Consensus), 2 of 3 agree (Majority Consensus), or all 3 differ (Divergent — highlighting the exact criteria causing the split).
- **What-If Sensitivity Redistribution:** Accepts temporary Level-1 weight overrides (`0`–`1`), scales the remaining Level-1 weights proportionally to sum to `1.0`, applies Level-2 sub-weights under `C6` to obtain temporary leaf weights, and recomputes AHP, TOPSIS, and SAW scores + rank-change deltas vs. baseline without mutating saved AHP matrices.

---

## 4. Application Architecture & UI Design

### 4.1 Tech Stack
- **Framework:** React 19 + TypeScript + Vite
- **Styling:** Tailwind CSS v4 (light academic-studio palette: slate/white cards, deep UGM navy `#0F2A4A`, warm academic gold `#C99700` accents, tabular-nums monospace tables for matrices)
- **Charts & Icons:** `recharts`, `lucide-react`
- **Testing:** `vitest`

### 4.2 File & Module Layout
```text
src/
├── types/dss.ts
├── data/
│   ├── ugmKosDataset.ts
│   └── ahpPresets.ts
├── engine/
│   ├── ahp.ts
│   ├── topsis.ts
│   ├── saw.ts
│   ├── comparison.ts
│   ├── validation.ts
│   └── __tests__/
│       ├── ahp.test.ts
│       ├── topsis.test.ts
│       ├── saw.test.ts
│       ├── comparison.test.ts
│       └── dataset.test.ts
├── store/
│   └── useDssStore.ts
├── components/
│   ├── layout/
│   │   ├── AppShell.tsx
│   │   └── TopStatusBar.tsx
│   ├── shared/
│   │   ├── MatrixTable.tsx
│   │   ├── FormulaBanner.tsx
│   │   └── RankBadge.tsx
│   ├── catalog/
│   │   ├── KosCatalogView.tsx
│   │   ├── KosFormModal.tsx
│   │   └── CriteriaManagerModal.tsx
│   ├── ahp/
│   │   ├── AhpView.tsx
│   │   ├── PairwiseSliderList.tsx
│   │   ├── PairwiseMatrixView.tsx
│   │   ├── ConsistencyCard.tsx
│   │   └── HierarchyTreeCard.tsx
│   ├── topsis/
│   │   └── TopsisView.tsx
│   ├── saw/
│   │   └── SawView.tsx
│   └── comparison/
│       ├── ComparisonView.tsx
│       ├── SensitivityLab.tsx
│       └── PrintReportView.tsx
├── App.tsx
└── main.tsx
```

### 4.3 The 5 Guided Workspace Tabs
1. **Kos & Criteria Catalog:**
   - Overview summary cards (active *kos* count, criteria count, current top consensus pick).
   - Filterable *kos* table/cards showing all 9 attributes (highlighting walking-radius counts with subtle badges for Bus Stops, Health, Masjid, Warung).
   - Enable/disable toggle per *kos*, Add/Edit/Delete *kos* modal, Manage Criteria modal, Preset selector, JSON Export/Import, and Reset Defaults.
2. **AHP Weighting & Ranking:**
   - Preset quick-switcher (Balanced / Budget Saver / Proximity & Comfort).
   - Interactive **Level-1 Pairwise Comparison** (6 criteria, 15 pairs) and **Level-2 Public Facilities Sub-Criteria Comparison** (4 sub-criteria, 6 pairs), toggleable between **Saaty 1–9 Slider Mode** (like IDSS 09 Slides 6–8) and **Matrix Grid View**.
   - Live **Normalization & Priority Vector** tables, **Consistency Check Cards** ($\lambda_{\max}, CI, RI, CR_1, CR_2, CIH_2, RIH_2, CRH_2$) with inconsistency offender highlight & 1-click "Apply Suggested Fix".
   - Visual **Hierarchy Tree** showing global leaf percentages summing to 100%, plus the **Full AHP Alternative Priority Matrix & Ranking**.
3. **TOPSIS Analysis:**
   - Uses AHP global weights (displays the active weight vector clearly).
   - Step-by-step expandable/visible panels for all 5 slides steps:
     - Step 1: Decision Matrix $X$ with column norms + Vector-Normalized Matrix $R$.
     - Step 2: Weighted Normalized Matrix $Y$.
     - Step 3: Positive ($A^+$) & Negative ($A^-$) Ideal Solutions with Benefit/Cost badges.
     - Step 4 & 5: $D_i^+$, $D_i^-$, Preference Score $V_i$, final rank table, and horizontal bar chart.
4. **SAW Analysis:**
   - Displays linear Benefit/Cost Normalized Matrix $R$, weighted contribution breakdown ($w_j r_{ij}$), final score $S_i$, and ranked bar chart.
5. **Comparison & What-If Lab:**
   - **Consensus Hero Banner** showing #1 pick across AHP, TOPSIS, and SAW plus Spearman $\rho$ pairwise agreement badges.
   - **Side-by-Side Ranking Table** showing Rank & Score for all 3 methods and rank spread per *kos*.
   - **Charts:** Grouped Bar Chart (normalized score comparison across methods) + Radar Chart comparing the top 3 *kos* across criteria.
   - **What-If Sensitivity Lab:** Live sliders for the 6 Level-1 criteria showing immediate rank updates & highlighting any rank reversal compared to the AHP baseline, with a "Reset to AHP Weights" button.
   - **Print / Save PDF Report** button triggering a clean `@media print` academic report layout.

---

## 5. State Management, Persistence & Validation

- **State & Derivation:** `DssState` holds only source inputs (`schemaVersion`, `criteria`, `alternatives`, `level1Pairs`, `subPairs`, `activePresetId`). All math results are derived via `useMemo`.
- **Persistence:** Debounced write to `localStorage` under key `ugm-kos-idss:v1`. Invalid/corrupted stored data falls back safely to defaults.
- **Validation Rules (`src/engine/validation.ts`):**
  - Cost criteria values must be finite numbers strictly `> 0`.
  - Benefit criteria values must be finite numbers `≥ 0` (rating criteria 1–10 guided by form min/max).
  - Pairwise ratios must be finite numbers in `[1/9, 9]`.
  - At least 2 enabled alternatives and 2 Level-1 criteria are required to compute rankings; otherwise calculation tabs display a clear actionable notice.
  - JSON import validates full structure, criterion ID references, and numeric constraints before updating state, surfacing specific inline errors if malformed.

---

## 6. Testing & Verification Plan

### 6.1 Automated Unit Tests (`vitest`)
1. **TOPSIS Slide Golden Test (`topsis.test.ts`):** Exact reproduction of IDSS 08 Slides 21–30 (DIY Warehouse: Ngemplak, Kalasan, Kota Gedhe; $W=(5,3,4,4,2)$) asserting $R$, $Y$, $A^+$, $A^-$ (using verified $y_1^- = 3.5328$), $D^+ = [0.9871, 0.7706, 2.4418]$, $D^- = [1.9849, 2.1991, 0.5104]$, $V = [0.6679, 0.7405, 0.1729]$, Winner = Kalasan.
2. **AHP Slide Golden Tests (`ahp.test.ts`):** Exact reproduction of IDSS 09 Study Case 1 & 2 (Motor Matic: 1-level & 2-level hierarchy) asserting Level-1 weights `[0.32, 0.56, 0.12]`, $\lambda_{\max} \approx 3.02$, $CI \approx 0.01$, $CR \approx 0.016$; Level-2 Model sub-criteria weights `[0.12, 0.56, 0.32]`, $CR_2 \approx 0.034$, $CRH_2 \approx 0.035$; and final ranking Vario (0.36) > Beat (0.28) > Mio (0.27) > Spin (0.09). Also tests Cost inverse normalization and inconsistency-pair flagging when $CR > 0.10$.
3. **SAW Tests (`saw.test.ts`):** Verifies Benefit ($x/\max$) & Cost ($\min/x$) normalization, weighted sums, and all-zero Benefit column safety.
4. **Comparison & Sensitivity Tests (`comparison.test.ts`):** Verifies Spearman $\rho$ (perfect match `+1`, exact reverse `-1`, ties), consensus labels, and What-If weight redistribution summing to `1.0`.
5. **UGM Dataset & Validation Tests (`dataset.test.ts`):** Verifies all 3 AHP presets satisfy $CR_1, CR_2, CRH_2 < 0.10$, leaf weights sum to `1.0`, all 8 *kos* records pass validation, and malformed JSON imports are rejected.

### 6.2 Build & UI Verification
- `npm test` passes with 0 failures.
- `npm run build` (`tsc -b && vite build`) passes with 0 TypeScript or bundling errors.
- Interactive smoke check in browser across all 5 tabs (CRUD, AHP sliders & consistency warning/fix, TOPSIS 5-step tables, SAW tables, Comparison charts, What-If sensitivity, JSON export/import).
