# Data Center Partnership Economics Tool — Spec Sheet

## 1. Purpose

A single-page web tool that models and visualizes the unit economics of a data center project structured as a partnership between two counterparties:

- **Shell Provider** — builds and owns the powered shell (site, building, power, cooling backbone) and leases it to the tenant under a long-term triple-net (NNN) lease.
- **CSP** — the tenant. Fits out the leased shell with IT/compute equipment (servers, GPUs) and sells compute/cloud services to end customers.

The tool lets a user adjust project assumptions (capacity, capex, rent, revenue, opex, hardware refresh cycles) and see, live, the cumulative ROI curve for each party over a configurable time horizon, plus key summary metrics (payback year, capex, ROI at horizon).

This is a **modeling and visualization tool**, not a forecasting product — all outputs are only as good as the assumptions entered. The UI should make that clear (see §7.5).

## 2. Core concepts

| Term | Definition |
|---|---|
| Facility capacity | Critical IT load, in megawatts (MW) |
| Shell capex | Total cost to build the shell, core, power, and cooling infrastructure ($M) |
| IT capex | Total cost of the tenant's fit-out and compute hardware ($M) |
| Base rent | Annual NNN rent paid by CSP to Shell Provider, quoted per MW |
| Escalator | Annual % increase applied to base rent |
| Lease term | Duration of the lease in years; rent and CSP occupancy assumed to stop after this unless "extend" scenario is toggled |
| Compute revenue | Annual gross revenue the CSP earns per MW from selling compute/cloud services |
| Opex % | CSP's power + operations cost, as a % of compute revenue |
| Refresh cycle | Interval (years) at which the CSP reinvests in hardware (GPU replacement) |
| Refresh capex % | Cost of a refresh event, as % of original IT capex |
| Cumulative ROI | `(cumulative net cash flow to date) / (initial capex) × 100`, per party, per year |
| Payback year | First year in which cumulative net cash flow ≥ 0 |

## 3. Data model (TypeScript)

```ts
interface ProjectInputs {
  capacityMW: number;              // 10–500

  // Shell provider assumptions
  shellCapexPerMW: number;         // $M/MW
  baseRentPerMW: number;           // $M/MW/year
  rentEscalatorPct: number;        // annual %, e.g. 2 = 2%
  leaseTermYears: number;          // 5–25

  // CSP assumptions
  itCapexPerMW: number;            // $M/MW
  computeRevenuePerMW: number;     // $M/MW/year, gross
  opexPctOfRevenue: number;        // 0–100
  refreshCycleYears: number;       // e.g. 3–8
  refreshCapexPct: number;         // % of original IT capex spent per refresh event

  // Modeling controls
  horizonYears: number;            // default 20, independent of lease term
  postLeaseScenario: "withdraw" | "extend"; // behavior after leaseTermYears
  postLeaseRentDeltaPct?: number;  // if "extend": rent reset vs prior escalated rent, e.g. +10%
}

interface YearlyCashFlow {
  year: number;
  shellRevenue: number;            // $M, rent received
  shellCapexOutlay: number;        // $M, usually only year 0
  shellNetCashFlow: number;
  shellCumulativeCashFlow: number;
  shellROIPct: number;

  cspRevenue: number;              // $M, compute revenue
  cspOpex: number;                 // $M
  cspRentPaid: number;             // $M, = shellRevenue (pass-through, kept separate for clarity)
  cspCapexOutlay: number;          // $M, initial + refresh events
  cspNetCashFlow: number;
  cspCumulativeCashFlow: number;
  cspROIPct: number;
}

interface ProjectSummary {
  totalCapexM: number;
  shellCapexM: number;
  cspCapexM: number;
  shellPaybackYear: number | null; // null = not reached within horizon
  cspPaybackYear: number | null;
  shellROIAtHorizonPct: number;
  cspROIAtHorizonPct: number;
  shellROIAtLeaseEndPct: number;
  cspROIAtLeaseEndPct: number;
}
```

## 4. Calculation engine

Pure functions, no side effects, fully unit-testable. Suggested module: `src/lib/economics.ts`.

```ts
function computeYearlyCashFlows(inputs: ProjectInputs): YearlyCashFlow[]
function computeSummary(inputs: ProjectInputs, flows: YearlyCashFlow[]): ProjectSummary
```

### 4.1 Shell provider, year `t` (t = 1…horizon)

```
leaseActive(t) = t <= leaseTermYears
                 OR (postLeaseScenario === "extend" AND t <= horizonYears)

rent(t):
  if t <= leaseTermYears:
      baseRentPerMW * capacityMW * (1 + rentEscalatorPct/100)^(t-1)
  else if postLeaseScenario === "extend":
      rent(leaseTermYears) * (1 + postLeaseRentDeltaPct/100) * (1 + rentEscalatorPct/100)^(t - leaseTermYears - 1)
  else:
      0

shellCapexOutlay(0) = -shellCapexPerMW * capacityMW
shellNetCashFlow(t) = rent(t)   [t >= 1]
shellCumulativeCashFlow(t) = shellCumulativeCashFlow(t-1) + shellNetCashFlow(t)
shellROIPct(t) = shellCumulativeCashFlow(t) / (shellCapexPerMW * capacityMW) * 100
```

### 4.2 CSP, year `t`

```
cspCapexOutlay(0) = -itCapexPerMW * capacityMW
refreshEvent(t) = leaseActive(t) AND t % refreshCycleYears === 0 AND t < horizonYears
refreshCapex(t) = refreshEvent(t) ? refreshCapexPct/100 * itCapexPerMW * capacityMW : 0

cspRevenue(t) = leaseActive(t) ? computeRevenuePerMW * capacityMW : 0
cspOpex(t) = cspRevenue(t) * opexPctOfRevenue/100
cspRentPaid(t) = rent(t)   [same value as shell revenue]

cspNetCashFlow(t) = cspRevenue(t) - cspOpex(t) - cspRentPaid(t) - refreshCapex(t)
cspCumulativeCashFlow(t) = cspCumulativeCashFlow(t-1) + cspNetCashFlow(t)
cspROIPct(t) = cspCumulativeCashFlow(t) / (itCapexPerMW * capacityMW) * 100
```

### 4.3 Payback

`paybackYear = min { t : cumulativeCashFlow(t) >= 0 }`, else `null` if never reached within `horizonYears`.

### 4.4 Notes for engineers

- Keep `computeRevenuePerMW` flat by default (no escalator) — real-world compute pricing tends to fall per unit over time even as volume grows, so escalating it is misleading. Do not add a revenue escalator unless a future spec explicitly asks for one.
- `t=0` is capex-only, no revenue/opex.
- Guard against divide-by-zero if `capacityMW` or capex fields are set to 0 (disable inputs at 0, clamp to a minimum, e.g. 1).
- All monetary values are in $M unless labeled otherwise. Keep units in variable names or a comment to avoid future unit-mixing bugs.

## 5. Input UI

Group into two labeled sections plus one top-level shared control, matching the mental model of "two parties, one shared asset":

**Shared**
- Facility capacity (MW) — slider, 10–500, step 5, default 50

**Shell provider**
- Shell capex ($M/MW) — slider, 5–25, step 0.5, default 11
- Base rent ($M/MW/yr) — slider, 0.5–3, step 0.1, default 1.7
- Rent escalator (%/yr) — slider, 0–5, step 0.5, default 2
- Lease term (years) — slider, 5–25, step 1, default 15

**CSP**
- IT / fit-out capex ($M/MW) — slider, 10–45, step 1, default 25
- Gross compute revenue ($M/MW/yr) — slider, 1–20, step 0.5, default 6
- Power + ops cost (% of revenue) — slider, 10–50, step 5, default 30
- Refresh cycle (years) — slider, 2–8, step 1, default 5
- Refresh capex (% of original) — slider, 30–100, step 5, default 70 (can be a secondary/advanced control, collapsed by default)

**Scenario controls**
- Modeling horizon (years) — slider or select, 10–30, default 20
- Post-lease behavior — toggle: "Withdraw at lease end" / "Extend at lease end"
- If "Extend": rent reset (%) — slider, -10 to +30, default +10

All sliders should show their current value and unit inline (not just a bare number). Debounce recompute on drag (recompute on every `input` event is fine given this is pure arithmetic — no need to throttle unless profiling shows jank).

## 6. Output UI

### 6.1 Summary cards (top of page, 4–6 cards)
- Total project capex
- Shell provider payback year
- CSP payback year
- Shell ROI at lease end / at horizon
- CSP ROI at lease end / at horizon

### 6.2 Primary chart — ROI over time
- Line chart, x-axis = year (0…horizon), y-axis = cumulative ROI %
- Two series: Shell provider (one color), CSP (second color)
- Vertical marker/annotation at `leaseTermYears` labeled "Lease expiry"
- If "extend" scenario selected, show the post-lease-end continuation with a visually distinct style (e.g. dashed) so the user can see the counterfactual
- Zero line should be visually emphasized (it's the breakeven reference)

### 6.3 Secondary chart (optional, nice-to-have)
- Stacked/grouped bar chart of annual net cash flow per party, to complement the cumulative ROI line (useful for spotting refresh-capex dips in the CSP's curve)

### 6.4 Scenario comparison (stretch goal)
- Allow the user to save the current input set as a named scenario ("Base case", "Aggressive CSP revenue", "Thailand build") and overlay 2–3 scenarios' ROI curves on the same chart for comparison. Store scenarios in local component state; persistence (localStorage/backend) is out of scope for v1.

## 7. Non-functional requirements

1. **Pure calculation layer**: the `economics.ts` module must have zero React dependencies and be independently unit-testable (Jest/Vitest). Write tests for at least: base case matches hand-calculated values, zero-capacity guard, withdraw vs extend divergence at lease end, refresh capex lands in the correct years.
2. **Type safety**: no `any`. All numeric inputs should be validated/clamped to their declared ranges before entering the calculation engine.
3. **Responsiveness**: usable at both desktop widths and ~768px tablet width. Charts should resize with container (use a resize-observer-based chart library or a responsive wrapper).
4. **Performance**: recompute is O(horizonYears), trivial — no memoization strictly required, but memoize the derived arrays (`useMemo`) keyed on the full input object to avoid re-render thrash on unrelated state changes.
5. **Accessibility**: charts need text alternatives (aria-label summarizing the trend, or an accompanying data table toggle). All sliders need associated `<label>`s.
6. **No backend required for v1** — this is a client-side calculator. If scenario persistence or sharing (e.g. shareable URL with encoded inputs) is wanted, encode `ProjectInputs` as a compact query-string param rather than standing up a database.

## 8. Suggested tech stack

- **React 18 + TypeScript**, Vite for tooling (fast enough for a single-page tool, no need for Next.js unless SSR/sharing pages is a requirement)
- **Charting**: Chart.js (via `react-chartjs-2`) or Recharts — either is fine; Recharts is more idiomatic React, Chart.js has better performance at large datasets (irrelevant here given ~20 data points, so pick based on team familiarity)
- **State**: local component state / `useState` + `useMemo` is sufficient; no need for Redux/Zustand for a tool this size
- **Styling**: Tailwind CSS or CSS modules — either is fine, keep it simple
- **Testing**: Vitest for the calculation engine, React Testing Library for a smoke test on the main view

## 9. Explicit non-goals for v1

- No multi-currency support (assume USD throughout)
- No inflation adjustment / discounting to present value (this is a nominal cash flow model; NPV/IRR could be a v2 addition if wanted — flag this open question to the team)
- No persistence/auth/multi-user — single-session, client-only
- No real-time data feeds (all inputs are user-entered assumptions, not pulled from any market-data API)

## 10. Open questions for the team before build

1. Do we want an NPV/IRR view in addition to simple cumulative ROI? (Would require a discount-rate input.)
2. Should the "extend" scenario support a variable rent reset per year, or is a single reset percentage sufficient for v1?
3. Do we want the tool to support side-by-side comparison of two full project configurations (e.g. "US build" vs "Thailand build"), or is single-scenario-at-a-time sufficient for v1?