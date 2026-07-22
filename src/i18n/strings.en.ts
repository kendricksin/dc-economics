/**
 * Tier-1 dictionary: short, markup-free strings (labels, units, chart titles,
 * tooltips, buttons). Long narrative prose lives in `report.en.tsx` instead,
 * because it carries inline markup that does not survive a flat string table.
 *
 * `strings.th.ts` is typed `Record<keyof typeof en, string>`, so any key added
 * here fails the build until Thai is supplied.
 */
export const en = {
  // --- Chrome -------------------------------------------------------------
  "nav.title": "Data-Center Partnership Economics",
  "nav.theme.toLight": "Switch to light theme",
  "nav.theme.toDark": "Switch to dark theme",
  "nav.theme.light": "Light",
  "nav.theme.dark": "Dark",
  "nav.lang.label": "Language",

  // --- Quick nav ----------------------------------------------------------
  "nav.onThisPage": "On this page",
  "nav.interactive": "(interactive model)",
  "nav.section.01": "The deal structure",
  "nav.section.02": "How the shell earns",
  "nav.section.03": "How the CSP earns",
  "nav.section.04": "The live model",
  "nav.section.05": "Reading the curves",
  "nav.section.06": "The completion point",
  "nav.section.07": "Withdraw vs. extend",

  // --- Hero ---------------------------------------------------------------
  "hero.chip.shell": "Shell provider",
  "hero.chip.shellSub": "· owns the shell, collects rent",
  "hero.chip.csp": "CSP",
  "hero.chip.cspSub": "· owns the compute, sells cloud",

  // --- Disclaimer banner --------------------------------------------------
  "disclaimer.label": "Important",
  "disclaimer.1":
    "This is an educational model — not a forecast, a valuation, or an offer of any kind.",
  "disclaimer.2":
    "Every default value is illustrative. Nothing here represents an actual transaction, facility, tenant, or party.",
  "disclaimer.3":
    "Figures are nominal USD millions, undiscounted (no NPV or IRR). This is not investment advice.",
  "disclaimer.4":
    "No data is collected. Every figure is computed in your own browser.",

  // --- Footer -------------------------------------------------------------
  "footer.1":
    "Modeling tool, not a forecast. All figures are nominal USD in millions and undiscounted — no NPV, no IRR, no time value of money. Outputs reflect only the assumptions entered above.",
  "footer.2":
    "Illustrative only. The default inputs are round numbers chosen to make the mechanics legible. They are not drawn from, and do not represent, any real data center, lease, tenant, or transaction.",
  "footer.3":
    "Not investment advice. Nothing on this page is an offer, a solicitation, a recommendation, or professional financial, legal, or tax advice. Do not rely on it for any investment or contracting decision.",
  "footer.4":
    "No warranty. Provided as-is, without warranty of any kind. You use it, and any conclusion you draw from it, entirely at your own risk.",
  "footer.5":
    "No data collected. The model runs entirely in your browser; nothing you enter is transmitted or stored on a server.",
  "footer.version": "Data-Center Partnership Economics · v1",

  // --- Model section ------------------------------------------------------
  "model.title": "The live model",
  "model.disclaimer":
    "A modeling tool, not a forecast — every output is only as good as the assumptions you enter.",

  // --- Summary cards ------------------------------------------------------
  "card.totalCapex": "Total project capex",
  "card.totalCapexSub": "Shell {shell} · IT {it}",
  "card.annualOpCost": "Annual operating cost",
  "card.annualOpCostSub": "CSP power + ops, steady state",
  "card.shellPayback": "Shell payback",
  "card.shellPaybackSub": "Cumulative rent ≥ shell capex",
  "card.cspPayback": "CSP payback",
  "card.cspPaybackSub": "Cumulative margin ≥ IT capex",
  "card.shellRoi": "Shell ROI",
  "card.cspRoi": "CSP ROI",
  "card.roiSub": "at year {year} · {pct} at lease end",
  "card.shellAnnRoi": "Shell annualized ROI",
  "card.cspAnnRoi": "CSP annualized ROI",
  "card.annRoiSub": "avg per year to lease end (yr {year})",

  // --- Control groups -----------------------------------------------------
  "group.shared": "Shared asset",
  "group.shell": "Shell provider",
  "group.csp": "CSP (tenant)",
  "group.scenario": "Scenario",
  "group.advanced": "Advanced · refresh capex",

  // --- Sliders ------------------------------------------------------------
  "slider.capacity": "Facility capacity",
  "slider.constructionMonths": "Construction period",
  "slider.shellCapex": "Shell capex",
  "slider.baseRent": "Base rent",
  "slider.rentEscalator": "Rent escalator",
  "slider.leaseTerm": "Lease term",
  "slider.itCapex": "IT / fit-out capex",
  "slider.computeRevenue": "Gross infra (compute) revenue",
  "slider.platformRevenue": "Platform revenue",
  "slider.opexPct": "Power + ops cost",
  "slider.refreshCycle": "Refresh cycle",
  "slider.refreshCapexPct": "Refresh capex (% of original)",
  "slider.horizon": "Modeling horizon",
  "slider.postLease": "Post-lease behavior",
  "slider.rentReset": "Rent reset at renewal",
  "postLease.withdraw": "Withdraw",
  "postLease.extend": "Extend",

  // --- Units --------------------------------------------------------------
  "unit.mw": "MW",
  "unit.monthsToCod": "mo to COD",
  "unit.mPerMw": "$M/MW",
  "unit.mPerMwYr": "$M/MW/yr",
  "unit.pctPerYr": "%/yr",
  "unit.years": "yrs",
  "unit.yearShort": "yr",
  "unit.pctOfInfra": "% of infra",
  "unit.pctOfRev": "% of rev",
  "unit.pct": "%",
  "unit.perYear": "/yr",
  "unit.pts": "pts",
  "unit.pctMonthlyRent": "% of monthly rent",

  // --- Shared time labels -------------------------------------------------
  "year.n": "Year {n}",
  "year.notReached": "Not reached",
  "phase.build": "Build",
  "phase.op": "Op {n}",
  "axis.build": "Build",
  "axis.opYear": "Y{n}",

  // --- ROI chart ----------------------------------------------------------
  "chart.roi.title": "Cumulative ROI by party",
  "chart.roi.hint": "Return on each party's own capex. 0% = capital fully recovered.",
  "chart.roi.aria":
    "Cumulative ROI over {horizon} years. Construction runs {months} months to commercial operation, then the shell provider ends at {shell} and the CSP at {csp}. Lease expires around year {leaseEnd}.",
  "chart.ref.construction": "Construction",
  "chart.ref.cod": "COD",
  "chart.ref.leaseExpiry": "Lease expiry",
  "legend.shellProvider": "Shell provider",
  "legend.shell": "Shell",
  "legend.csp": "CSP",
  "legend.postLease": "Post-lease (extend)",
  "legend.scenario": "scenario",
  "table.show": "Show data table",
  "table.hide": "Hide data table",
  "table.year": "Year",
  "table.phase": "Phase",
  "table.shellRoi": "Shell ROI",
  "table.cspRoi": "CSP ROI",

  // --- Cash-flow chart ----------------------------------------------------
  "chart.cf.title": "Net cash flow by period",
  "chart.cf.hint":
    "“Build” = construction capex; Y1… = operating years. Downward CSP bars are refresh years.",
  "tooltip.construction": "Construction",
  "tooltip.shellNet": "Shell net",
  "tooltip.cspNet": "CSP net",
  "tooltip.ofWhichPlatform": "of which platform",
  "tooltip.ofWhichRefresh": "of which refresh",

  // --- Completion section -------------------------------------------------
  "completion.title": "Completion-point sensitivity",
  "completion.disclaimer":
    "Bonus & penalty are expressed as a % of one month's base rent, charged per month of variance from the target date.",
  "completion.timing": "Completion vs. target date",
  "completion.timingHint": "negative = ahead of schedule · positive = delayed",
  "timing.early": "{n} mo early",
  "timing.late": "{n} mo late",
  "timing.onTime": "On time",
  "completion.bonusLegend": "Early-completion bonus",
  "completion.bonusLabel": "Bonus per month early",
  "completion.bonusHint":
    "Applies when the shell is delivered ahead of the target date.",
  "completion.penaltyLegend": "Late-completion penalty",
  "completion.penaltyLabel": "Penalty per month late",
  "completion.penaltyHint":
    "Liquidated damages that apply when delivery slips past the target date.",
  "roi5.metric": "Metric",
  "roi5.col.onTime": "On-time",
  "roi5.col.scenario": "Scenario",
  "roi5.metric.roi5": "5-yr ROI",
  "roi5.metric.annualized": "Annualized at lease end",
  "roi5.metric.breakeven": "Years to breakeven",

  // --- Completion ROI chart -----------------------------------------------
  "chart.croi.title": "ROI trajectory after COD",
  "chart.croi.hint": "Cumulative ROI at each operating year — read off year 5, 10, 15…",
  "chart.croi.aria":
    "Cumulative ROI by operating year after COD. By year {year}, shell provider reaches {shell} and CSP {csp} under the current scenario.",
  "tooltip.yearAfterCod": "Year {n} after COD",
  "tooltip.onTimeSuffix": "on-time",
  "tooltip.scenarioSuffix": "scenario",
} as const;

export type StringKey = keyof typeof en;
