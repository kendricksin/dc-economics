// Pure calculation engine for the data-center partnership economics model.
//
// ZERO React dependencies — this module is independently unit-testable.
// All monetary values are in $M (millions of USD) unless a name says otherwise.
// All per-MW rates are $M per MW.
//
// TIME MODEL. Time is a continuous number of years from groundbreaking (t=0).
// The construction period is specified in whole months and can be fractional in
// years: C = constructionMonths / 12 (e.g. 18 months = 1.5 years).
//   - Construction spans calendar time [0, C). The shell provider commits its
//     shell capex at groundbreaking; the CSP commits its IT capex at COD.
//   - Commercial-operation date (COD) is at calendar time t = C. Operations then
//     run in WHOLE operating years k = 1..N, each occupying [C+k-1, C+k). Keeping
//     operating years whole keeps rent escalation, refresh timing and the lease
//     term exact; the fractional construction period only shifts the calendar
//     position of everything after COD (and so the payback, expressed in decimal
//     calendar years).
// Each row's `year` is its calendar time (decimal): 0 (build start), C (COD), then
// C+1, C+2, … at the end of each operating year.

// ---------------------------------------------------------------------------
// Types (mirror spec §3)
// ---------------------------------------------------------------------------

export type PostLeaseScenario = "withdraw" | "extend";

export interface ProjectInputs {
  capacityMW: number; // 10–500

  // Shell provider assumptions
  shellCapexPerMW: number; // $M/MW
  constructionMonths: number; // 3–48; build time before commercial operation (COD)
  baseRentPerMW: number; // $M/MW/year
  rentEscalatorPct: number; // annual %, e.g. 2 = 2%
  leaseTermYears: number; // 5–25 (measured from COD)

  // CSP assumptions
  itCapexPerMW: number; // $M/MW
  computeRevenuePerMW: number; // $M/MW/year, gross infrastructure/compute revenue (flat)
  platformRevenuePctOfInfra: number; // 50–500; platform/software revenue as % of infra revenue
  opexPctOfRevenue: number; // 0–100, applied to INFRASTRUCTURE revenue (power + ops)
  refreshCycleYears: number; // e.g. 3–8
  refreshCapexPct: number; // % of original IT capex per refresh event

  // Modeling controls
  horizonYears: number; // default 20, independent of lease term
  postLeaseScenario: PostLeaseScenario;
  postLeaseRentDeltaPct: number; // if "extend": rent reset vs prior escalated rent
}

export type Phase = "construction" | "operations";

export interface YearlyCashFlow {
  year: number; // calendar time in years from groundbreaking (may be fractional)
  phase: Phase;
  operatingYear: number; // 0 during construction, 1.. from COD onward
  shellRevenue: number; // $M, rent received
  shellCapexOutlay: number; // $M, negative outlays (build)
  shellNetCashFlow: number;
  shellCumulativeCashFlow: number;
  shellROIPct: number;

  cspRevenue: number; // $M, infrastructure/compute revenue
  cspPlatformRevenue: number; // $M, platform/software revenue layered on top
  cspOpex: number; // $M, power + ops (scales with infrastructure revenue only)
  cspRentPaid: number; // $M, == shellRevenue (pass-through, kept separate for clarity)
  cspCapexOutlay: number; // $M, initial + refresh events (negative)
  cspNetCashFlow: number;
  cspCumulativeCashFlow: number;
  cspROIPct: number;
}

export interface ProjectSummary {
  totalCapexM: number;
  shellCapexM: number;
  cspCapexM: number;
  /** CSP power + operations cost per operating year ($M), steady-state. */
  annualOperatingCostM: number;
  shellPaybackYear: number | null; // decimal calendar years; null = not within horizon
  cspPaybackYear: number | null;
  shellROIAtHorizonPct: number;
  cspROIAtHorizonPct: number;
  shellROIAtLeaseEndPct: number;
  cspROIAtLeaseEndPct: number;
  /** Calendar year (from groundbreaking) at which the lease ends. */
  leaseEndYear: number;
  /** Simple annualized ROI at lease end = cumulative ROI ÷ years elapsed since t=0. */
  shellAnnualizedROIAtLeaseEndPct: number;
  cspAnnualizedROIAtLeaseEndPct: number;
}

// ---------------------------------------------------------------------------
// Input validation / clamping (spec §7.2, §4.4)
// ---------------------------------------------------------------------------

const clamp = (v: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, v));

/**
 * Clamp every numeric input to its declared range before it enters the engine.
 * Capacity and both capex-per-MW fields are floored at 1 so ROI denominators
 * (and other divisors) can never be zero (spec §4.4 divide-by-zero guard).
 */
export function sanitizeInputs(raw: ProjectInputs): ProjectInputs {
  return {
    capacityMW: clamp(raw.capacityMW, 1, 500),
    shellCapexPerMW: Math.max(1, clamp(raw.shellCapexPerMW, 1, 25)),
    constructionMonths: Math.round(clamp(raw.constructionMonths, 3, 48)),
    baseRentPerMW: clamp(raw.baseRentPerMW, 0, 3),
    rentEscalatorPct: clamp(raw.rentEscalatorPct, 0, 5),
    leaseTermYears: Math.round(clamp(raw.leaseTermYears, 5, 25)),
    itCapexPerMW: Math.max(1, clamp(raw.itCapexPerMW, 1, 45)),
    computeRevenuePerMW: clamp(raw.computeRevenuePerMW, 0, 20),
    platformRevenuePctOfInfra: clamp(raw.platformRevenuePctOfInfra, 50, 500),
    opexPctOfRevenue: clamp(raw.opexPctOfRevenue, 0, 100),
    refreshCycleYears: Math.round(clamp(raw.refreshCycleYears, 1, 8)),
    refreshCapexPct: clamp(raw.refreshCapexPct, 0, 100),
    horizonYears: Math.round(clamp(raw.horizonYears, 1, 30)),
    postLeaseScenario: raw.postLeaseScenario === "extend" ? "extend" : "withdraw",
    postLeaseRentDeltaPct: clamp(raw.postLeaseRentDeltaPct, -10, 30),
  };
}

// ---------------------------------------------------------------------------
// Core operating-year primitives (spec §4.1 / §4.2). All keyed to the whole
// operating year k = 1..N (years since COD), independent of the build length.
// ---------------------------------------------------------------------------

/** Construction period in years (fractional): months / 12. */
export function constructionYearsOf(p: ProjectInputs): number {
  return p.constructionMonths / 12;
}

/** Is the tenant occupying (and the CSP operating) in operating year k? */
function leaseActiveOp(k: number, p: ProjectInputs): boolean {
  if (k < 1) return false;
  if (k <= p.leaseTermYears) return true;
  return p.postLeaseScenario === "extend";
}

/** Annual rent ($M) for operating year k (escalated; reset on extend). */
function rentOp(k: number, p: ProjectInputs): number {
  if (!leaseActiveOp(k, p)) return 0;
  const baseAnnual = p.baseRentPerMW * p.capacityMW;
  if (k <= p.leaseTermYears) {
    return baseAnnual * Math.pow(1 + p.rentEscalatorPct / 100, k - 1);
  }
  const rentAtLeaseEnd =
    baseAnnual * Math.pow(1 + p.rentEscalatorPct / 100, p.leaseTermYears - 1);
  return (
    rentAtLeaseEnd *
    (1 + p.postLeaseRentDeltaPct / 100) *
    Math.pow(1 + p.rentEscalatorPct / 100, k - p.leaseTermYears - 1)
  );
}

/** Does a hardware-refresh capex event land in operating year k (not the last, k=N)? */
function refreshEventOp(k: number, n: number, p: ProjectInputs): boolean {
  return leaseActiveOp(k, p) && k % p.refreshCycleYears === 0 && k < n;
}

// ---------------------------------------------------------------------------
// computeYearlyCashFlows (spec §4)
// ---------------------------------------------------------------------------

export function computeYearlyCashFlows(rawInputs: ProjectInputs): YearlyCashFlow[] {
  const p = sanitizeInputs(rawInputs);

  const shellCapexM = p.shellCapexPerMW * p.capacityMW; // positive magnitude
  const itCapexM = p.itCapexPerMW * p.capacityMW; // positive magnitude
  const C = constructionYearsOf(p);

  // Whole operating years that fit within the modeling horizon after COD.
  const n = Math.max(0, Math.floor(p.horizonYears - C));

  const flows: YearlyCashFlow[] = [];
  let shellCum = 0;
  let cspCum = 0;

  const pushRow = (
    year: number,
    phase: Phase,
    opYear: number,
    shellRevenue: number,
    shellCapexOutlay: number,
    cspRevenue: number,
    cspPlatformRevenue: number,
    cspOpex: number,
    cspRentPaid: number,
    cspCapexOutlay: number,
  ) => {
    const shellNet = shellRevenue + shellCapexOutlay;
    shellCum += shellNet;
    const cspNet =
      cspRevenue + cspPlatformRevenue - cspOpex - cspRentPaid + cspCapexOutlay;
    cspCum += cspNet;
    flows.push({
      year,
      phase,
      operatingYear: opYear,
      shellRevenue,
      shellCapexOutlay,
      shellNetCashFlow: shellNet,
      shellCumulativeCashFlow: shellCum,
      shellROIPct: (shellCum / shellCapexM) * 100,
      cspRevenue,
      cspPlatformRevenue,
      cspOpex,
      cspRentPaid,
      cspCapexOutlay,
      cspNetCashFlow: cspNet,
      cspCumulativeCashFlow: cspCum,
      cspROIPct: (cspCum / itCapexM) * 100,
    });
  };

  // t = 0: groundbreaking. Shell provider commits its capex.
  pushRow(0, "construction", 0, 0, -shellCapexM, 0, 0, 0, 0, 0);

  // t = C: commercial-operation date. CSP installs its compute (IT capex).
  pushRow(C, "construction", 0, 0, 0, 0, 0, 0, 0, -itCapexM);

  // Operating years k = 1..N, each ending at calendar time C + k.
  for (let k = 1; k <= n; k++) {
    const active = leaseActiveOp(k, p);
    const shellRevenue = rentOp(k, p);
    const cspRevenue = active ? p.computeRevenuePerMW * p.capacityMW : 0;
    // Platform/software layer, sized off infrastructure revenue — near-pure margin,
    // so the power+ops opex still scales only with infrastructure revenue.
    const cspPlatformRevenue = cspRevenue * (p.platformRevenuePctOfInfra / 100);
    const cspOpex = cspRevenue * (p.opexPctOfRevenue / 100);
    const refreshCapex = refreshEventOp(k, n, p)
      ? (p.refreshCapexPct / 100) * itCapexM
      : 0;
    pushRow(
      C + k,
      "operations",
      k,
      shellRevenue,
      0,
      cspRevenue,
      cspPlatformRevenue,
      cspOpex,
      shellRevenue, // cspRentPaid == rent (pass-through)
      -refreshCapex,
    );
  }

  return flows;
}

// ---------------------------------------------------------------------------
// computeSummary (spec §4.3, §6.1)
// ---------------------------------------------------------------------------

/**
 * Payback in DECIMAL calendar years: the exact time cumulative cash flow first
 * crosses zero, linearly interpolated between the bracketing rows. null if it
 * never turns positive within the horizon.
 */
function paybackYear(
  flows: YearlyCashFlow[],
  pick: (f: YearlyCashFlow) => number,
): number | null {
  for (let i = 1; i < flows.length; i++) {
    const prev = pick(flows[i - 1]);
    const cur = pick(flows[i]);
    if (cur >= 0 && prev < 0) {
      const t0 = flows[i - 1].year;
      const t1 = flows[i].year;
      const frac = prev === cur ? 0 : (0 - prev) / (cur - prev);
      return t0 + frac * (t1 - t0);
    }
    if (cur >= 0 && i === 1) return flows[i].year; // already positive at first step
  }
  return null;
}

/** ROI at a given operating year (falls back to the last operating row if beyond horizon). */
function roiAtOperatingYear(
  flows: YearlyCashFlow[],
  opYear: number,
  pick: (f: YearlyCashFlow) => number,
): number {
  const opRows = flows.filter((f) => f.phase === "operations");
  if (opRows.length === 0) return -100;
  const row = opRows.find((f) => f.operatingYear === opYear) ?? opRows[opRows.length - 1];
  return pick(row);
}

export function computeSummary(
  rawInputs: ProjectInputs,
  flows: YearlyCashFlow[],
): ProjectSummary {
  const p = sanitizeInputs(rawInputs);
  const shellCapexM = p.shellCapexPerMW * p.capacityMW;
  const cspCapexM = p.itCapexPerMW * p.capacityMW;
  const C = constructionYearsOf(p);

  // Lease ends leaseTermYears after COD -> operating year = leaseTermYears.
  const shellROIAtLeaseEndPct = roiAtOperatingYear(flows, p.leaseTermYears, (f) => f.shellROIPct);
  const cspROIAtLeaseEndPct = roiAtOperatingYear(flows, p.leaseTermYears, (f) => f.cspROIPct);
  // Calendar time from groundbreaking to lease end = construction + lease term.
  const leaseEndYear = C + p.leaseTermYears;
  const yearsToLeaseEnd = Math.max(1, leaseEndYear);

  const opRows = flows.filter((f) => f.phase === "operations");
  const horizonROI = (pick: (f: YearlyCashFlow) => number): number =>
    opRows.length ? pick(opRows[opRows.length - 1]) : -100;

  // Steady-state CSP power + ops cost per operating year ($M).
  const annualOperatingCostM =
    p.computeRevenuePerMW * p.capacityMW * (p.opexPctOfRevenue / 100);

  return {
    totalCapexM: shellCapexM + cspCapexM,
    shellCapexM,
    cspCapexM,
    annualOperatingCostM,
    shellPaybackYear: paybackYear(flows, (f) => f.shellCumulativeCashFlow),
    cspPaybackYear: paybackYear(flows, (f) => f.cspCumulativeCashFlow),
    shellROIAtHorizonPct: horizonROI((f) => f.shellROIPct),
    cspROIAtHorizonPct: horizonROI((f) => f.cspROIPct),
    shellROIAtLeaseEndPct,
    cspROIAtLeaseEndPct,
    leaseEndYear,
    shellAnnualizedROIAtLeaseEndPct: shellROIAtLeaseEndPct / yearsToLeaseEnd,
    cspAnnualizedROIAtLeaseEndPct: cspROIAtLeaseEndPct / yearsToLeaseEnd,
  };
}

// ---------------------------------------------------------------------------
// Completion-point overlay (feature request): how delivering the powered shell
// early or late reshapes each party's FIRST-5-YEAR ROI, plus the liquidated-
// damages / bonus transfer between the parties.
// ---------------------------------------------------------------------------

export interface CompletionInputs {
  completionDeltaMonths: number; // -12..+18; negative = early, positive = late
  earlyBonusPctPerMonth: number; // % of ONE month's base rent, per month early (CSP -> Provider)
  latePenaltyPctPerMonth: number; // % of ONE month's base rent, per month late (Provider -> CSP)
}

export interface PartyRoiPair {
  shellRoi5yrPct: number;
  cspRoi5yrPct: number;
  /** Cumulative ROI ÷ calendar years from groundbreaking to lease end. */
  shellAnnualizedRoiAtLeaseEndPct: number;
  cspAnnualizedRoiAtLeaseEndPct: number;
  /** Calendar years from groundbreaking to cumulative ≥ 0; null = never. */
  shellBreakevenYears: number | null;
  cspBreakevenYears: number | null;
}

/** Cumulative ROI at one operating-year milestone, on-time vs. the completion scenario. */
export interface CompletionRoiPoint {
  operatingYear: number; // years after COD (1..)
  shellOnTimeRoiPct: number;
  shellScenarioRoiPct: number;
  cspOnTimeRoiPct: number;
  cspScenarioRoiPct: number;
}

export interface CompletionImpact {
  onTime: PartyRoiPair;
  scenario: PartyRoiPair;
  /** Cumulative ROI trajectory over every operating year within the horizon. */
  series: CompletionRoiPoint[];
  /** Signed $M flowing to the shell provider (+ early bonus received, − late penalty paid). */
  shellBonusOrPenaltyM: number;
  /** Signed $M flowing to the CSP (+ late penalty received, − early bonus paid). */
  cspBonusOrPenaltyM: number;
  monthsEarly: number; // >= 0
  monthsLate: number; // >= 0
}

/**
 * Cumulative net cash flow at the end of the 5th OPERATING year, i.e. 5 years of
 * operation measured from COD, net of the construction-period capex. Falls back to
 * the last available operating row if the horizon is shorter.
 */
function fiveYearCumulative(
  flows: YearlyCashFlow[],
  pick: (f: YearlyCashFlow) => number,
): number {
  const opRows = flows.filter((f) => f.phase === "operations");
  if (opRows.length === 0) return pick(flows[flows.length - 1]);
  const row = opRows.find((f) => f.operatingYear === 5) ?? opRows[opRows.length - 1];
  return pick(row);
}

/**
 * Cumulative net cash flow at the end of operating year `k`, falling back to the
 * last operating row when the horizon stops short of it.
 */
function cumulativeAtOperatingYear(
  flows: YearlyCashFlow[],
  k: number,
  pick: (f: YearlyCashFlow) => number,
): number {
  const opRows = flows.filter((f) => f.phase === "operations");
  if (opRows.length === 0) return pick(flows[flows.length - 1]);
  const row = opRows.find((f) => f.operatingYear === k) ?? opRows[opRows.length - 1];
  return pick(row);
}

/**
 * Operating years after COD until cumulative cash flow first reaches zero, with
 * the completion level-shift applied from COD onward (the bonus/penalty settles
 * at hand-over, and the gained/lost operating months are front-loaded there
 * too). Interpolates within the year. Returns null if it never turns positive.
 */
function breakevenOperatingYears(
  flows: YearlyCashFlow[],
  pick: (f: YearlyCashFlow) => number,
  shiftM: number,
): number | null {
  const buildRows = flows.filter((f) => f.phase === "construction");
  const opRows = flows.filter((f) => f.phase === "operations");
  if (opRows.length === 0) return null;

  // Position at COD: all capex committed, plus the completion shift.
  let prev = (buildRows.length > 0 ? pick(buildRows[buildRows.length - 1]) : 0) + shiftM;
  let prevYear = 0;

  for (const f of opRows) {
    const cur = pick(f) + shiftM;
    if (cur >= 0) {
      if (prev >= 0) return prevYear;
      return prevYear + (0 - prev) / (cur - prev);
    }
    prev = cur;
    prevYear = f.operatingYear;
  }
  return null;
}

/**
 * Model the commissioning-date variance. ROI is measured over a fixed window of
 * 5 years from the PLANNED commercial-operation date (COD):
 *
 *  - Early by m months: each party captures m/12 of an extra operating year that
 *    would otherwise have been construction time. The CSP pays the provider an
 *    early-completion bonus.
 *  - Late by m months:  m/12 of an operating year is lost at the front (idle
 *    capital, no rent). The provider pays the CSP a late-completion penalty.
 *
 * All deltas are added to the on-time 5-year cumulative, then divided by that
 * party's capex to get the scenario ROI.
 */
export function computeCompletionImpact(
  rawInputs: ProjectInputs,
  c: CompletionInputs,
): CompletionImpact {
  const p = sanitizeInputs(rawInputs);
  const flows = computeYearlyCashFlows(p);

  const shellCapexM = p.shellCapexPerMW * p.capacityMW;
  const itCapexM = p.itCapexPerMW * p.capacityMW;

  const shellBase = fiveYearCumulative(flows, (f) => f.shellCumulativeCashFlow);
  const cspBase = fiveYearCumulative(flows, (f) => f.cspCumulativeCashFlow);

  const shellCum = (f: YearlyCashFlow) => f.shellCumulativeCashFlow;
  const cspCum = (f: YearlyCashFlow) => f.cspCumulativeCashFlow;

  const codYears = constructionYearsOf(p);
  const shellLeaseEndCum = cumulativeAtOperatingYear(flows, p.leaseTermYears, shellCum);
  const cspLeaseEndCum = cumulativeAtOperatingYear(flows, p.leaseTermYears, cspCum);

  const delta = clamp(c.completionDeltaMonths, -12, 18);
  const monthsEarly = delta < 0 ? -delta : 0;
  const monthsLate = delta > 0 ? delta : 0;

  // Year-1 annual figures drive the marginal operating month (revenue is flat;
  // year-1 rent is the un-escalated base rent).
  const annualRent = p.baseRentPerMW * p.capacityMW;
  const monthlyBaseRent = annualRent / 12;
  const annualRevenue = p.computeRevenuePerMW * p.capacityMW;
  const annualPlatform = annualRevenue * (p.platformRevenuePctOfInfra / 100);
  const annualOpex = annualRevenue * (p.opexPctOfRevenue / 100);
  const cspMonthlyMargin =
    (annualRevenue + annualPlatform - annualOpex - annualRent) / 12;

  const bonus =
    (clamp(c.earlyBonusPctPerMonth, 0, 100) / 100) * monthlyBaseRent * monthsEarly;
  const penalty =
    (clamp(c.latePenaltyPctPerMonth, 0, 100) / 100) *
    monthlyBaseRent *
    monthsLate;

  // Operating-time deltas (signed): early adds months, late removes months.
  const shellRentDeltaM = monthlyBaseRent * (monthsEarly - monthsLate);
  const cspMarginDeltaM = cspMonthlyMargin * (monthsEarly - monthsLate);

  // Net transfers: provider receives bonus, pays penalty; CSP is the mirror.
  const shellBonusOrPenaltyM = bonus - penalty;
  const cspBonusOrPenaltyM = penalty - bonus;

  // The completion effect is a one-time level shift on cumulative cash flow
  // (extra/lost front-loaded operating months + the bonus/penalty transfer),
  // so it applies identically at every horizon.
  const shellTotalDeltaM = shellRentDeltaM + shellBonusOrPenaltyM;
  const cspTotalDeltaM = cspMarginDeltaM + cspBonusOrPenaltyM;

  /**
   * Build one party-pair for a given level shift. Delivering early or late also
   * moves COD in calendar time, and the lease runs from actual hand-over — so
   * both the annualization denominator and the breakeven date shift with it.
   */
  const sideFor = (shiftMonths: number): PartyRoiPair => {
    const cod = codYears + shiftMonths / 12;
    const leaseEndYear = cod + p.leaseTermYears;
    const shellShift = shiftMonths === 0 ? 0 : shellTotalDeltaM;
    const cspShift = shiftMonths === 0 ? 0 : cspTotalDeltaM;

    const shellRoiAtLeaseEnd = ((shellLeaseEndCum + shellShift) / shellCapexM) * 100;
    const cspRoiAtLeaseEnd = ((cspLeaseEndCum + cspShift) / itCapexM) * 100;

    const shellBe = breakevenOperatingYears(flows, shellCum, shellShift);
    const cspBe = breakevenOperatingYears(flows, cspCum, cspShift);

    return {
      shellRoi5yrPct: ((shellBase + shellShift) / shellCapexM) * 100,
      cspRoi5yrPct: ((cspBase + cspShift) / itCapexM) * 100,
      shellAnnualizedRoiAtLeaseEndPct: shellRoiAtLeaseEnd / Math.max(1, leaseEndYear),
      cspAnnualizedRoiAtLeaseEndPct: cspRoiAtLeaseEnd / Math.max(1, leaseEndYear),
      shellBreakevenYears: shellBe === null ? null : cod + shellBe,
      cspBreakevenYears: cspBe === null ? null : cod + cspBe,
    };
  };

  const onTime = sideFor(0);
  const scenario = sideFor(delta);

  // Cumulative ROI trajectory across every operating year within the horizon —
  // lets the reader see the on-time vs. scenario gap at 5, 10, 15 years, etc.
  const series: CompletionRoiPoint[] = flows
    .filter((f) => f.phase === "operations")
    .map((f) => ({
      operatingYear: f.operatingYear,
      shellOnTimeRoiPct: f.shellROIPct,
      shellScenarioRoiPct:
        ((f.shellCumulativeCashFlow + shellTotalDeltaM) / shellCapexM) * 100,
      cspOnTimeRoiPct: f.cspROIPct,
      cspScenarioRoiPct:
        ((f.cspCumulativeCashFlow + cspTotalDeltaM) / itCapexM) * 100,
    }));

  return {
    onTime,
    scenario,
    series,
    shellBonusOrPenaltyM,
    cspBonusOrPenaltyM,
    monthsEarly,
    monthsLate,
  };
}

// ---------------------------------------------------------------------------
// Default scenario (spec §5 defaults) — shared by the UI and the prose.
// ---------------------------------------------------------------------------

export const DEFAULT_INPUTS: ProjectInputs = {
  capacityMW: 50,
  shellCapexPerMW: 9,
  constructionMonths: 24,
  baseRentPerMW: 1.8,
  rentEscalatorPct: 2,
  leaseTermYears: 10,
  itCapexPerMW: 25,
  computeRevenuePerMW: 3.5,
  platformRevenuePctOfInfra: 200,
  opexPctOfRevenue: 30,
  refreshCycleYears: 5,
  refreshCapexPct: 70,
  horizonYears: 20,
  postLeaseScenario: "extend",
  postLeaseRentDeltaPct: 10,
};

export const DEFAULT_COMPLETION: CompletionInputs = {
  completionDeltaMonths: 0,
  earlyBonusPctPerMonth: 50,
  latePenaltyPctPerMonth: 75,
};
