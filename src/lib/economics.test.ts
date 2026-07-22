import { describe, expect, it } from "vitest";
import {
  DEFAULT_INPUTS,
  computeCompletionImpact,
  computeSummary,
  computeYearlyCashFlows,
  type ProjectInputs,
  type YearlyCashFlow,
} from "./economics";

const base = (over: Partial<ProjectInputs> = {}): ProjectInputs => ({
  ...DEFAULT_INPUTS,
  ...over,
});

/** The operating-year row with index k. */
const op = (flows: YearlyCashFlow[], k: number): YearlyCashFlow =>
  flows.find((f) => f.phase === "operations" && f.operatingYear === k)!;

/** Operating years present, in order. */
const opYears = (flows: YearlyCashFlow[]): number[] =>
  flows.filter((f) => f.phase === "operations").map((f) => f.operatingYear);

describe("cash-flow structure & base-case hand-calc (12-month build => COD at year 1)", () => {
  const flows = computeYearlyCashFlows(base({ constructionMonths: 12 }));

  it("row 0 is groundbreaking: shell commits capex, CSP nothing yet", () => {
    expect(flows[0].year).toBe(0);
    expect(flows[0].phase).toBe("construction");
    expect(flows[0].shellCapexOutlay).toBe(-450); // 9 * 50
    expect(flows[0].cspCapexOutlay).toBe(0);
    expect(flows[0].shellROIPct).toBeCloseTo(-100, 6);
  });

  it("second row is COD: CSP commits IT capex, no revenue yet", () => {
    const cod = flows[1];
    expect(cod.year).toBeCloseTo(1, 6); // C = 12/12
    expect(cod.phase).toBe("construction");
    expect(cod.cspCapexOutlay).toBe(-1250); // 25 * 50
    expect(cod.cspRevenue).toBe(0);
    expect(cod.cspROIPct).toBeCloseTo(-100, 6);
  });

  it("operating year 1: rent un-escalated, platform layered on infra", () => {
    const y1 = op(flows, 1);
    expect(y1.year).toBeCloseTo(2, 6); // C + 1
    expect(y1.shellRevenue).toBeCloseTo(90, 6); // 1.8 * 50
    expect(y1.cspRevenue).toBeCloseTo(175, 6); // 3.5 * 50
    expect(y1.cspPlatformRevenue).toBeCloseTo(350, 6); // 200% of infra
    expect(y1.cspOpex).toBeCloseTo(52.5, 6); // 30% of infra
    expect(y1.cspRentPaid).toBeCloseTo(90, 6);
    expect(y1.cspNetCashFlow).toBeCloseTo(175 + 350 - 52.5 - 90, 6);
  });

  it("operating year 2 applies one escalator step to rent", () => {
    expect(op(flows, 2).shellRevenue).toBeCloseTo(90 * 1.02, 6);
  });

  it("cspRentPaid always equals shellRevenue (pass-through)", () => {
    for (const f of flows) expect(f.cspRentPaid).toBeCloseTo(f.shellRevenue, 9);
  });
});

describe("refresh capex placement (operating years)", () => {
  it("lands on cycle multiples, inside the lease, and not in the final operating year", () => {
    const flows = computeYearlyCashFlows(
      base({
        constructionMonths: 12,
        refreshCycleYears: 5,
        leaseTermYears: 15,
        horizonYears: 25,
        postLeaseScenario: "withdraw",
      }),
    );
    const refreshYears = flows
      .filter((f) => f.phase === "operations" && f.cspCapexOutlay < 0)
      .map((f) => f.operatingYear);
    expect(refreshYears).toEqual([5, 10, 15]);
  });

  it("no refresh after lease end under withdraw", () => {
    const flows = computeYearlyCashFlows(
      base({
        constructionMonths: 12,
        refreshCycleYears: 3,
        leaseTermYears: 8,
        horizonYears: 20,
        postLeaseScenario: "withdraw",
      }),
    );
    const refreshYears = flows
      .filter((f) => f.phase === "operations" && f.cspCapexOutlay < 0)
      .map((f) => f.operatingYear);
    expect(refreshYears).toEqual([3, 6]);
  });

  it("refresh magnitude = refreshCapexPct% of original IT capex", () => {
    const flows = computeYearlyCashFlows(
      base({ refreshCycleYears: 5, refreshCapexPct: 70 }),
    );
    expect(op(flows, 5).cspCapexOutlay).toBeCloseTo(-875, 6); // 70% of 1250
  });
});

describe("withdraw vs extend divergence at lease end", () => {
  const common = { constructionMonths: 12, leaseTermYears: 15, horizonYears: 20 } as const;
  const withdraw = computeYearlyCashFlows(base({ ...common, postLeaseScenario: "withdraw" }));
  const extend = computeYearlyCashFlows(
    base({ ...common, postLeaseScenario: "extend", postLeaseRentDeltaPct: 10 }),
  );

  it("identical through operating year 15", () => {
    for (let k = 1; k <= 15; k++) {
      expect(op(extend, k).shellRevenue).toBeCloseTo(op(withdraw, k).shellRevenue, 9);
      expect(op(extend, k).cspNetCashFlow).toBeCloseTo(op(withdraw, k).cspNetCashFlow, 9);
    }
  });

  it("withdraw stops rent & compute after lease end", () => {
    const y16 = op(withdraw, 16);
    expect(y16.shellRevenue).toBe(0);
    expect(y16.cspRevenue).toBe(0);
    expect(y16.cspNetCashFlow).toBe(0);
  });

  it("extend resets rent +10% off escalated lease-end rent, then re-escalates", () => {
    const rentAtLeaseEnd = 90 * Math.pow(1.02, 14);
    expect(op(extend, 16).shellRevenue).toBeCloseTo(rentAtLeaseEnd * 1.1, 6);
    expect(op(extend, 16).cspRevenue).toBeCloseTo(175, 6);
    expect(op(extend, 17).shellRevenue).toBeCloseTo(rentAtLeaseEnd * 1.1 * 1.02, 6);
  });
});

describe("fractional construction period (months)", () => {
  it("18 months => COD at year 1.5, operating year 1 ends at 2.5", () => {
    const flows = computeYearlyCashFlows(base({ constructionMonths: 18 }));
    expect(flows[1].year).toBeCloseTo(1.5, 6);
    expect(op(flows, 1).year).toBeCloseTo(2.5, 6);
    // no revenue before COD
    expect(flows[0].cspRevenue).toBe(0);
    expect(flows[1].cspRevenue).toBe(0);
  });

  it("a longer build pushes the shell payback out (in decimal years)", () => {
    const shortP = base({ constructionMonths: 6 });
    const longP = base({ constructionMonths: 48 });
    const shortPay = computeSummary(shortP, computeYearlyCashFlows(shortP)).shellPaybackYear;
    const longPay = computeSummary(longP, computeYearlyCashFlows(longP)).shellPaybackYear;
    expect(shortPay).not.toBeNull();
    expect(longPay).not.toBeNull();
    expect(longPay!).toBeGreaterThan(shortPay!);
  });

  it("operating years fit within the horizon after COD", () => {
    // horizon 20, C = 2 -> 18 whole operating years.
    expect(opYears(computeYearlyCashFlows(base({ constructionMonths: 24, horizonYears: 20 })))).toHaveLength(18);
    // horizon 20, C = 1.5 -> floor(18.5) = 18 operating years.
    expect(opYears(computeYearlyCashFlows(base({ constructionMonths: 18, horizonYears: 20 })))).toHaveLength(18);
  });
});

describe("platform revenue", () => {
  it("scales with the % lever; opex tracks only infrastructure revenue", () => {
    const at100 = op(computeYearlyCashFlows(base({ platformRevenuePctOfInfra: 100 })), 1);
    const at300 = op(computeYearlyCashFlows(base({ platformRevenuePctOfInfra: 300 })), 1);
    expect(at100.cspPlatformRevenue).toBeCloseTo(175, 6);
    expect(at300.cspPlatformRevenue).toBeCloseTo(525, 6);
    expect(at100.cspOpex).toBeCloseTo(at300.cspOpex, 9);
  });

  it("lifts CSP horizon ROI", () => {
    const lean = base({ platformRevenuePctOfInfra: 50 });
    const rich = base({ platformRevenuePctOfInfra: 500 });
    const leanSum = computeSummary(lean, computeYearlyCashFlows(lean));
    const richSum = computeSummary(rich, computeYearlyCashFlows(rich));
    expect(richSum.cspROIAtHorizonPct).toBeGreaterThan(leanSum.cspROIAtHorizonPct);
  });
});

describe("zero / degenerate input guards", () => {
  it("zero capacity stays finite", () => {
    for (const f of computeYearlyCashFlows(base({ capacityMW: 0 }))) {
      expect(Number.isFinite(f.shellROIPct)).toBe(true);
      expect(Number.isFinite(f.cspROIPct)).toBe(true);
    }
  });

  it("zero capex fields are floored so ROI stays finite", () => {
    for (const f of computeYearlyCashFlows(base({ shellCapexPerMW: 0, itCapexPerMW: 0 }))) {
      expect(Number.isFinite(f.shellROIPct)).toBe(true);
      expect(Number.isFinite(f.cspROIPct)).toBe(true);
    }
  });
});

describe("computeSummary", () => {
  it("total capex, annual operating cost, and shell payback", () => {
    const inputs = base();
    const s = computeSummary(inputs, computeYearlyCashFlows(inputs));
    expect(s.totalCapexM).toBeCloseTo(450 + 1250, 6);
    expect(s.annualOperatingCostM).toBeCloseTo(52.5, 6); // 3.5*50*0.30
    expect(s.shellPaybackYear).not.toBeNull();
    expect(s.shellPaybackYear!).toBeGreaterThan(0);
  });

  it("payback is a decimal calendar year (interpolated, not an integer boundary)", () => {
    const inputs = base();
    const s = computeSummary(inputs, computeYearlyCashFlows(inputs));
    // Should generally land off an integer given fractional interpolation.
    expect(s.shellPaybackYear! % 1).not.toBe(0);
  });

  it("annualized ROI = cumulative ROI at lease end ÷ (construction + lease term)", () => {
    const inputs = base({ constructionMonths: 24, leaseTermYears: 15 });
    const s = computeSummary(inputs, computeYearlyCashFlows(inputs));
    expect(s.leaseEndYear).toBeCloseTo(17, 6); // 2 + 15
    expect(s.shellAnnualizedROIAtLeaseEndPct).toBeCloseTo(s.shellROIAtLeaseEndPct / 17, 6);
    expect(s.cspAnnualizedROIAtLeaseEndPct).toBeCloseTo(s.cspROIAtLeaseEndPct / 17, 6);
  });

  it("payback null when cumulative never turns positive within the horizon", () => {
    const inputs = base({ baseRentPerMW: 0.5, horizonYears: 10, rentEscalatorPct: 0 });
    const s = computeSummary(inputs, computeYearlyCashFlows(inputs));
    expect(s.shellPaybackYear).toBeNull();
  });
});

describe("computeCompletionImpact", () => {
  it("on-time (delta 0) leaves ROI unchanged and transfers nothing", () => {
    const impact = computeCompletionImpact(base(), {
      completionDeltaMonths: 0,
      earlyBonusPctPerMonth: 50,
      latePenaltyPctPerMonth: 75,
    });
    expect(impact.shellBonusOrPenaltyM).toBe(0);
    expect(impact.cspBonusOrPenaltyM).toBe(0);
    expect(impact.scenario.shellRoi5yrPct).toBeCloseTo(impact.onTime.shellRoi5yrPct, 9);
    expect(impact.scenario.cspRoi5yrPct).toBeCloseTo(impact.onTime.cspRoi5yrPct, 9);
  });

  it("late delivery is a Provider→CSP transfer (opposite signs)", () => {
    const impact = computeCompletionImpact(base(), {
      completionDeltaMonths: 6,
      earlyBonusPctPerMonth: 50,
      latePenaltyPctPerMonth: 75,
    });
    expect(impact.monthsLate).toBe(6);
    expect(impact.shellBonusOrPenaltyM).toBeLessThan(0);
    expect(impact.cspBonusOrPenaltyM).toBeGreaterThan(0);
    expect(impact.shellBonusOrPenaltyM).toBeCloseTo(-impact.cspBonusOrPenaltyM, 9);
    expect(impact.scenario.shellRoi5yrPct).toBeLessThan(impact.onTime.shellRoi5yrPct);
  });

  it("early delivery pays a bonus from CSP to Provider (opposite signs)", () => {
    const impact = computeCompletionImpact(base(), {
      completionDeltaMonths: -4,
      earlyBonusPctPerMonth: 50,
      latePenaltyPctPerMonth: 75,
    });
    expect(impact.monthsEarly).toBe(4);
    expect(impact.shellBonusOrPenaltyM).toBeGreaterThan(0);
    expect(impact.cspBonusOrPenaltyM).toBeLessThan(0);
    expect(impact.scenario.shellRoi5yrPct).toBeGreaterThan(impact.onTime.shellRoi5yrPct);
  });

  it("returns an ROI trajectory; on-time year 5 matches the 5-yr pair", () => {
    const impact = computeCompletionImpact(base({ constructionMonths: 24, horizonYears: 20 }), {
      completionDeltaMonths: 6,
      earlyBonusPctPerMonth: 50,
      latePenaltyPctPerMonth: 75,
    });
    // C = 2, horizon 20 -> 18 operating years.
    expect(impact.series).toHaveLength(18);
    expect(impact.series[0].operatingYear).toBe(1);
    const oy5 = impact.series.find((pt) => pt.operatingYear === 5)!;
    expect(oy5.shellOnTimeRoiPct).toBeCloseTo(impact.onTime.shellRoi5yrPct, 6);
    expect(oy5.cspScenarioRoiPct).toBeCloseTo(impact.scenario.cspRoi5yrPct, 6);
  });

  it("scenario ROI is a constant pt-shift off the on-time curve at every horizon", () => {
    const impact = computeCompletionImpact(base(), {
      completionDeltaMonths: -8,
      earlyBonusPctPerMonth: 50,
      latePenaltyPctPerMonth: 75,
    });
    const gaps = impact.series.map((pt) => pt.cspScenarioRoiPct - pt.cspOnTimeRoiPct);
    for (const g of gaps) expect(g).toBeCloseTo(gaps[0], 6);
  });

  it("on-time breakeven & annualized ROI agree with computeSummary", () => {
    const inputs = base();
    const s = computeSummary(inputs, computeYearlyCashFlows(inputs));
    const impact = computeCompletionImpact(inputs, {
      completionDeltaMonths: 0,
      earlyBonusPctPerMonth: 50,
      latePenaltyPctPerMonth: 75,
    });
    // Same quantity reached two different ways — the overlay must not drift
    // from the headline model when there is no completion variance.
    expect(impact.onTime.shellBreakevenYears).toBeCloseTo(s.shellPaybackYear!, 6);
    expect(impact.onTime.cspBreakevenYears).toBeCloseTo(s.cspPaybackYear!, 6);
    expect(impact.onTime.shellAnnualizedRoiAtLeaseEndPct).toBeCloseTo(
      s.shellAnnualizedROIAtLeaseEndPct,
      6,
    );
    expect(impact.onTime.cspAnnualizedRoiAtLeaseEndPct).toBeCloseTo(
      s.cspAnnualizedROIAtLeaseEndPct,
      6,
    );
  });

  it("early delivery pulls breakeven in and lifts annualized return", () => {
    const c = { earlyBonusPctPerMonth: 0, latePenaltyPctPerMonth: 0 };
    const impact = computeCompletionImpact(base(), { ...c, completionDeltaMonths: -6 });
    expect(impact.scenario.shellBreakevenYears!).toBeLessThan(
      impact.onTime.shellBreakevenYears!,
    );
    expect(impact.scenario.shellAnnualizedRoiAtLeaseEndPct).toBeGreaterThan(
      impact.onTime.shellAnnualizedRoiAtLeaseEndPct,
    );
  });

  it("late delivery pushes breakeven out and drags annualized return down", () => {
    const c = { earlyBonusPctPerMonth: 0, latePenaltyPctPerMonth: 0 };
    const impact = computeCompletionImpact(base(), { ...c, completionDeltaMonths: 9 });
    expect(impact.scenario.shellBreakevenYears!).toBeGreaterThan(
      impact.onTime.shellBreakevenYears!,
    );
    expect(impact.scenario.shellAnnualizedRoiAtLeaseEndPct).toBeLessThan(
      impact.onTime.shellAnnualizedRoiAtLeaseEndPct,
    );
  });

  it("breakeven is null when cumulative never turns positive", () => {
    const impact = computeCompletionImpact(
      base({ baseRentPerMW: 0.5, horizonYears: 10, rentEscalatorPct: 0 }),
      { completionDeltaMonths: 0, earlyBonusPctPerMonth: 0, latePenaltyPctPerMonth: 0 },
    );
    expect(impact.onTime.shellBreakevenYears).toBeNull();
  });

  it("penalty transfer scales linearly with months late", () => {
    const c = { earlyBonusPctPerMonth: 50, latePenaltyPctPerMonth: 75 };
    const two = computeCompletionImpact(base(), { ...c, completionDeltaMonths: 2 });
    const six = computeCompletionImpact(base(), { ...c, completionDeltaMonths: 6 });
    expect(six.cspBonusOrPenaltyM).toBeCloseTo(3 * two.cspBonusOrPenaltyM, 6);
  });
});
