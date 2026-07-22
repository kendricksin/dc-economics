import { useMemo, useState } from "react";
import {
  computeCompletionImpact,
  DEFAULT_COMPLETION,
  type CompletionInputs,
  type ProjectInputs,
} from "../lib/economics";
import { useThemeColors } from "../lib/useThemeColors";
import { fmtMoneyM, fmtPct, fmtYearValue } from "../lib/format";
import { Slider } from "./Slider";
import { CompletionRoiChart } from "./CompletionRoiChart";
import { useI18n } from "../i18n";

interface CompletionSectionProps {
  inputs: ProjectInputs;
}

type Translate = ReturnType<typeof useI18n>["t"];

function timingLabel(months: number, t: Translate): { text: string; cls: string } {
  if (months < 0) return { text: t("timing.early", { n: -months }), cls: "is-early" };
  if (months > 0) return { text: t("timing.late", { n: months }), cls: "is-late" };
  return { text: t("timing.onTime"), cls: "" };
}

function deltaClass(v: number): string {
  if (v > 0.05) return "delta-up";
  if (v < -0.05) return "delta-down";
  return "delta-flat";
}

interface Metric {
  label: string;
  onTime: string;
  scenario: string;
  /** Signed change, already oriented so that positive = better for the party. */
  direction: number;
}

/**
 * One party's on-time vs scenario figures. Three metrics side by side rather
 * than one, because completion timing moves them in different ways: the ROI
 * level shifts with the cash transfer, while the annualized figure and the
 * breakeven date also move because COD itself slides in calendar time.
 */
function PartyCard({
  party,
  swatch,
  variant,
  metrics,
}: {
  party: string;
  swatch: string;
  variant: "shell" | "csp";
  metrics: Metric[];
}) {
  const { t } = useI18n();
  return (
    <div className={`roi5-card roi5-card--${variant}`}>
      <p className="roi5-card__party">
        <span className="swatch" style={{ background: swatch }} />
        {party}
      </p>
      <table className="roi5-table">
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">{t("roi5.metric")}</span>
            </th>
            <th scope="col">{t("roi5.col.onTime")}</th>
            <th scope="col">{t("roi5.col.scenario")}</th>
          </tr>
        </thead>
        <tbody>
          {metrics.map((m) => (
            <tr key={m.label}>
              <th scope="row">{m.label}</th>
              <td className="tnum">{m.onTime}</td>
              <td className={`tnum ${deltaClass(m.direction)}`}>{m.scenario}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CompletionSection({ inputs }: CompletionSectionProps) {
  const colors = useThemeColors();
  const { t, report } = useI18n();
  const [c, setC] = useState<CompletionInputs>(DEFAULT_COMPLETION);
  const patch = (p: Partial<CompletionInputs>) => setC((prev) => ({ ...prev, ...p }));

  const impact = useMemo(() => computeCompletionImpact(inputs, c), [inputs, c]);

  const isEarly = c.completionDeltaMonths < 0;
  const isLate = c.completionDeltaMonths > 0;
  const tl = timingLabel(c.completionDeltaMonths, t);

  /** A metric where a higher number is the better outcome. */
  const metric = (
    label: string,
    onTime: number,
    scenario: number,
    fmt: (v: number) => string,
  ): Metric => ({
    label,
    onTime: fmt(onTime),
    scenario: fmt(scenario),
    direction: scenario - onTime,
  });

  /** Breakeven: earlier is better, so the direction is inverted. Unreached
   *  breakeven has no number to compare, and reads as neutral. */
  const yearsMetric = (
    label: string,
    onTime: number | null,
    scenario: number | null,
  ): Metric => ({
    label,
    onTime: onTime === null ? "—" : fmtYearValue(onTime),
    scenario: scenario === null ? "—" : fmtYearValue(scenario),
    direction: onTime === null || scenario === null ? 0 : onTime - scenario,
  });

  // Plain-language transfer readout, authored per language in `report.*.tsx`.
  const transfer = (() => {
    if (impact.cspBonusOrPenaltyM > 0.001) {
      const forgoneRent = fmtMoneyM(
        impact.monthsLate * ((inputs.baseRentPerMW * inputs.capacityMW) / 12),
      );
      return report.transferLate(
        impact.monthsLate,
        fmtMoneyM(impact.cspBonusOrPenaltyM),
        forgoneRent,
      );
    }
    if (impact.shellBonusOrPenaltyM > 0.001) {
      return report.transferEarly(
        impact.monthsEarly,
        fmtMoneyM(impact.shellBonusOrPenaltyM),
      );
    }
    return report.transferOnTime;
  })();

  const hasScenario = c.completionDeltaMonths !== 0;

  return (
    <div className="model">
      <div className="model__head">
        <div>
          <h3 className="model__title">{t("completion.title")}</h3>
        </div>
        <p className="model__disclaimer">{t("completion.disclaimer")}</p>
      </div>

      <div className="completion__grid">
        <div>
          <div className="control-group">
            <div className="control-group__body">
              <Slider
                id="completionDeltaMonths"
                label={t("completion.timing")}
                value={c.completionDeltaMonths}
                min={-12}
                max={18}
                step={1}
                format={(v) => timingLabel(v, t).text}
                onChange={(v) => patch({ completionDeltaMonths: v })}
              />
              <div className="timing-readout">
                <div className={`timing-readout__value ${tl.cls}`}>{tl.text}</div>
                <div className="timing-readout__label">{t("completion.timingHint")}</div>
              </div>
            </div>
          </div>

          <div className={`control-group ${!isEarly ? "is-dim" : ""}`}>
            <div className="control-group__legend">{t("completion.bonusLegend")}</div>
            <div className="control-group__body">
              <Slider
                id="earlyBonusPctPerMonth"
                label={t("completion.bonusLabel")}
                value={c.earlyBonusPctPerMonth}
                min={0}
                max={100}
                step={5}
                unit={t("unit.pctMonthlyRent")}
                disabled={!isEarly}
                onChange={(v) => patch({ earlyBonusPctPerMonth: v })}
              />
              {!isEarly ? (
                <p className="branch-hint">{t("completion.bonusHint")}</p>
              ) : null}
            </div>
          </div>

          <div className={`control-group ${!isLate ? "is-dim" : ""}`}>
            <div className="control-group__legend">{t("completion.penaltyLegend")}</div>
            <div className="control-group__body">
              <Slider
                id="latePenaltyPctPerMonth"
                label={t("completion.penaltyLabel")}
                value={c.latePenaltyPctPerMonth}
                min={0}
                max={100}
                step={5}
                unit={t("unit.pctMonthlyRent")}
                disabled={!isLate}
                onChange={(v) => patch({ latePenaltyPctPerMonth: v })}
              />
              {!isLate ? (
                <p className="branch-hint">{t("completion.penaltyHint")}</p>
              ) : null}
            </div>
          </div>
        </div>

        <div className="output">
          <div className="roi5">
            <PartyCard
              party={t("legend.shellProvider")}
              variant="shell"
              swatch={colors.shell}
              metrics={[
                metric(
                  t("roi5.metric.roi5"),
                  impact.onTime.shellRoi5yrPct,
                  impact.scenario.shellRoi5yrPct,
                  (v) => fmtPct(v, 1),
                ),
                metric(
                  t("roi5.metric.annualized"),
                  impact.onTime.shellAnnualizedRoiAtLeaseEndPct,
                  impact.scenario.shellAnnualizedRoiAtLeaseEndPct,
                  (v) => `${fmtPct(v, 1)}${t("unit.perYear")}`,
                ),
                yearsMetric(
                  t("roi5.metric.breakeven"),
                  impact.onTime.shellBreakevenYears,
                  impact.scenario.shellBreakevenYears,
                ),
              ]}
            />
            <PartyCard
              party={t("legend.csp")}
              variant="csp"
              swatch={colors.csp}
              metrics={[
                metric(
                  t("roi5.metric.roi5"),
                  impact.onTime.cspRoi5yrPct,
                  impact.scenario.cspRoi5yrPct,
                  (v) => fmtPct(v, 1),
                ),
                metric(
                  t("roi5.metric.annualized"),
                  impact.onTime.cspAnnualizedRoiAtLeaseEndPct,
                  impact.scenario.cspAnnualizedRoiAtLeaseEndPct,
                  (v) => `${fmtPct(v, 1)}${t("unit.perYear")}`,
                ),
                yearsMetric(
                  t("roi5.metric.breakeven"),
                  impact.onTime.cspBreakevenYears,
                  impact.scenario.cspBreakevenYears,
                ),
              ]}
            />
          </div>

          <CompletionRoiChart series={impact.series} hasScenario={hasScenario} />

          <div className="transfer-line">{transfer}</div>
        </div>
      </div>
    </div>
  );
}
