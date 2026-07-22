# Data-Center Partnership Economics

An interactive report on the unit economics of a hyperscale data-center
partnership — the kind of deal where one party builds and owns the **powered
shell** and leases it triple-net, while a **cloud service provider (CSP)** fills
it with compute and sells cloud.

The two sides have almost nothing in common on their income statements, and the
report is built to make that legible: seven narrative sections that teach the
structure, wrapped around a live model you can drag. Available in **English and
Thai**.

> **This is an educational model, not a forecast.** Every default is
> illustrative and does not represent any actual transaction, facility, or
> party. Figures are nominal USD millions, undiscounted. Nothing here is
> investment advice.

---

## Quick start

```bash
npm install
npm run dev          # → http://localhost:5173
npm test             # engine unit tests
npm run build        # tsc -b && vite build → dist/
```

Or with Docker — `docker-compose.override.yml` is merged automatically, so the
plain commands are the local ones:

```bash
docker compose up dev              # Vite + HMR      → http://localhost:5173
docker compose up --build web      # nginx prod build → http://localhost:8080
docker compose run --rm test       # Vitest, once
```

To run exactly what deploys (no override merged):

```bash
docker compose -f docker-compose.yml up --build web
```

Deployment to Cloud Run is documented in [DEPLOY.md](./DEPLOY.md).

---

## What the model does

`src/lib/economics.ts` is the whole model. It is **pure** — no React import, no
side effects, every input clamped to its declared range — which is why it can be
tested directly and why translation never touches it.

### Time

Time is a continuous number of years from groundbreaking at `t = 0`.
Construction is specified in **whole months** and is fractional in years:
`C = constructionMonths / 12`.

```
 t=0                          t=C                    t=C+leaseTerm
  │                            │                            │
  ├──── construction ──────────┤──── operating years ───────┤────▶
  │                            │                            │
  shell capex committed        COD:                     lease expiry
                               IT capex committed,
                               rent + revenue begin
```

Operating years stay **whole** from COD (`k = 1..N`), so rent escalation,
refresh timing, and lease term are exact integers while the build itself can be
any number of months. Payback interpolates within the year and is reported as a
decimal.

### The two cash flows

The shell provider's side is deliberately dull — that is the asset class:

```
shell net(k) = baseRent × capacity × (1 + escalator)^(k-1)
```

The CSP's is richer and lumpier:

```
CSP net(k) = infra revenue + platform revenue − opex − rent − refresh capex(k)
```

Three details drive most of the interesting behavior:

- **Platform revenue** is sized as a percentage of infrastructure revenue
  (default 200%) and treated as near-pure margin, since power and ops scale with
  the hardware, not the software. It is the difference between a colocation
  reseller and a cloud platform.
- **Refresh capex** lands every `refreshCycleYears` at `refreshCapexPct` of the
  original IT capex — a cliff, not a curve, and the reason the CSP's cumulative
  line is a sawtooth.
- **Post-lease** is a fork: `withdraw` flatlines both parties at lease end;
  `extend` renews at a reset rent and draws the continuation dashed.

At the current defaults the CSP reaches payback **first** (~year 5.3 against the
shell provider's ~6.8), carried by platform margin — and then gives ground back
at every refresh, so from operating year 10 onward its cumulative curve sits
*below* the landlord's despite selling the higher-value product. That crossover
is the whole point of the chart, and it is sensitive to the inputs: drop
platform revenue toward 50% and the CSP stops reaching payback at all.

### Completion-point overlay

`computeCompletionImpact` is a separate pure function layered on the same
inputs. It answers a narrower question: if the shell is delivered early or late
against the target COD, and the contract carries an early-completion bonus or
late-completion liquidated damages, what does that do to each party?

It reports three things per party, on-time versus scenario: **5-year ROI**,
**annualized ROI at lease end**, and **years to breakeven**. They move for
different reasons, which is why all three are shown — the ROI level shifts with
the cash transfer and the gained/lost operating months, while the annualized
figure and the breakeven date *also* move because COD itself slides in calendar
time and the lease runs from actual hand-over.

On the cumulative curve the effect is a constant level shift, so the scenario
line is a fixed point-offset from the on-time one at every horizon — verified by
test, as is the requirement that with zero variance the overlay's breakeven and
annualized figures reproduce `computeSummary` exactly.

### Explicitly out of scope

No NPV, no IRR, no discounting, no multi-currency, no persistence, no live data.
The point is to make the mechanics visible, not to price a deal.

---

## Project layout

```
src/
  lib/
    economics.ts          the model — pure, React-free, no `any`
    economics.test.ts     28 Vitest cases against it
    format.ts             money / percent / year formatters (language-free)
    useThemeColors.ts     resolves CSS vars to concrete colors for SVG
  i18n/
    index.tsx             I18nProvider + useI18n()
    strings.{en,th}.ts    short labels, `t(key, vars)`
    report.ts             ReportCopy interface
    report.{en,th}.tsx    narrative prose as ReactNode
  components/
    ModelSection.tsx      the interactive band: controls left, outputs right
    Controls.tsx          grouped sliders (shared / shell / CSP / scenario)
    SummaryCards.tsx      capex, operating cost, payback, ROI, annualized ROI
    RoiChart.tsx          cumulative ROI by party, construction band, COD marker
    CashFlowChart.tsx     net cash flow per period, surfaces refresh dips
    CompletionSection.tsx completion-timing sliders + 5-yr ROI comparison
    CompletionRoiChart.tsx  on-time vs scenario ROI trajectory
    DisclaimerBanner.tsx  the non-dismissible notice under the hero
  styles/
    tokens.css            color / type / space tokens, light + dark
    app.css               layout and components
App.tsx                   report shell: sections + embedded model
spec.md                   the original specification
```

---

## Internationalization

Two tiers, no i18n library.

**Short strings** live in `src/i18n/strings.en.ts` / `strings.th.ts` and are read
through `t("card.totalCapex")`. Interpolation is `{name}` substitution only — no
plurals, no ICU.

**Narrative prose** lives in `src/i18n/report.en.tsx` / `report.th.tsx` as
`ReactNode` fields on a shared `ReportCopy` interface. Prose carries inline
markup (`<strong>`, term spans, formula blocks), which does not survive a flat
string table, so each language authors its own markup and reads as a real
translation rather than a filled-in template.

Both Thai files are typed against their English counterparts —
`Record<keyof typeof en, string>` and `: ReportCopy` — so **`npm run build` is
the completeness gate**: add a key without a Thai value and `tsc` fails.

### Adding a language

1. Add `strings.<lang>.ts` typed `Record<keyof typeof en, string>`.
2. Add `report.<lang>.tsx` typed `: ReportCopy`.
3. Register both in the `TABLES` / `REPORTS` maps in `src/i18n/index.tsx` and
   add the code to `Lang`.
4. If the script needs its own face, append it *behind* the Latin fonts in
   `--font-display` / `--font-body` in `tokens.css`, so Latin glyphs keep
   rendering in Poppins/Inter and only the new script falls through. Thai does
   this with Prompt and Noto Sans Thai; the browser fetches those subsets only
   when Thai is actually displayed.

Language is persisted to `localStorage` under `dc-lang` and sets both
`<html lang>` and `data-lang` (the CSS hook for per-script line-height and
wrapping rules).

---

## Design notes

- **Series colors** are `#135a9c` (shell) and `#2f9e57` (CSP) in light,
  `#4a90d0` / `#4aa85d` in dark — validated CVD-safe with adjacent ΔE of 25.5
  and 18.7. Color is never the only encoding: every chart also carries a legend,
  and the completion chart distinguishes on-time from scenario by line style.
- **SVG cannot resolve CSS `var()`** in presentation attributes, so
  `useThemeColors` reads the computed values and re-reads on both the
  `prefers-color-scheme` media query and a `MutationObserver` on `data-theme`.
- **Theming** is token-level. Dark values are declared under both the media
  query and the `[data-theme]` scopes, so the OS setting and the in-page toggle
  both win in the right order.
- **Accessibility**: charts expose a summarizing `aria-label`, the ROI chart has
  a toggleable data table, and reduced-motion is respected.

---

## Deployment

The container is a two-stage build — Node builds the static site, nginx serves
it. It listens on `$PORT` (defaulting to `8080`) via `nginx.conf.template`,
rendered by the nginx image's envsubst entrypoint at start-up, which is what
makes it drop-in compatible with Cloud Run.

See [DEPLOY.md](./DEPLOY.md).
