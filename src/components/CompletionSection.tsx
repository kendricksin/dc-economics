import { useMemo, useState } from "react";
import {
  computeCompletionImpact,
  DEFAULT_COMPLETION,
  type CompletionInputs,
  type ProjectInputs,
} from "../lib/economics";
import { useThemeColors } from "../lib/useThemeColors";
import { fmtMoneyM, fmtPct, fmtSignedPts } from "../lib/format";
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

/** One party's on-time vs scenario 5-year ROI, with the delta. */
function Roi5Card({
  party,
  swatch,
  variant,
  onTime,
  scenario,
}: {
  party: string;
  swatch: string;
  variant: "shell" | "csp";
  onTime: number;
  scenario: number;
}) {
  const { t } = useI18n();
  const delta = scenario - onTime;
  return (
    <div className={`roi5-card roi5-card--${variant}`}>
      <p className="roi5-card__party">
        <span className="swatch" style={{ background: swatch }} />
        {party}
      </p>
      <div className="roi5-row">
        <span className="roi5-row__k">{t("roi5.onTime")}</span>
        <span className="roi5-row__v">{fmtPct(onTime, 1)}</span>
      </div>
      <div className="roi5-row">
        <span className="roi5-row__k">{t("roi5.scenario")}</span>
        <span className="roi5-row__v">{fmtPct(scenario, 1)}</span>
      </div>
      <div className="roi5-delta">
        <span className="roi5-row__k">{t("roi5.delta")}</span>
        <span className={`roi5-delta__v ${deltaClass(delta)}`}>
          {fmtSignedPts(delta, t("unit.pts"))}
        </span>
      </div>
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
            <Roi5Card
              party={t("legend.shellProvider")}
              variant="shell"
              swatch={colors.shell}
              onTime={impact.onTime.shellRoi5yrPct}
              scenario={impact.scenario.shellRoi5yrPct}
            />
            <Roi5Card
              party={t("legend.csp")}
              variant="csp"
              swatch={colors.csp}
              onTime={impact.onTime.cspRoi5yrPct}
              scenario={impact.scenario.cspRoi5yrPct}
            />
          </div>

          <CompletionRoiChart series={impact.series} hasScenario={hasScenario} />

          <div className="transfer-line">{transfer}</div>
        </div>
      </div>
    </div>
  );
}
