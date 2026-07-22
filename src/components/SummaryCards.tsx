import type { ProjectInputs, ProjectSummary } from "../lib/economics";
import { fmtMoneyM, fmtPct, fmtYearValue } from "../lib/format";
import { useI18n } from "../i18n";

interface SummaryCardsProps {
  summary: ProjectSummary;
  inputs: ProjectInputs;
}

function RoiValue({ pct }: { pct: number }) {
  return (
    <div className={`card__value tnum ${pct < 0 ? "is-negative" : ""}`}>
      {pct > 0 ? "+" : ""}
      {fmtPct(pct)}
    </div>
  );
}

/** Top-of-model summary cards (spec §6.1). */
export function SummaryCards({ summary, inputs }: SummaryCardsProps) {
  const { t } = useI18n();

  const payback = (y: number | null) =>
    y === null ? t("year.notReached") : t("year.n", { n: fmtYearValue(y) });

  return (
    <div className="cards">
      <div className="card card--total">
        <p className="card__label">{t("card.totalCapex")}</p>
        <div className="card__value tnum">{fmtMoneyM(summary.totalCapexM)}</div>
        <p className="card__sub">
          {t("card.totalCapexSub", {
            shell: fmtMoneyM(summary.shellCapexM),
            it: fmtMoneyM(summary.cspCapexM),
          })}
        </p>
      </div>

      <div className="card card--csp">
        <p className="card__label">{t("card.annualOpCost")}</p>
        <div className="card__value tnum">
          {fmtMoneyM(summary.annualOperatingCostM)}
          <span className="card__unit">{t("unit.perYear")}</span>
        </div>
        <p className="card__sub">{t("card.annualOpCostSub")}</p>
      </div>

      <div className="card card--shell">
        <p className="card__label">{t("card.shellPayback")}</p>
        <div
          className={`card__value tnum ${
            summary.shellPaybackYear === null ? "is-null" : ""
          }`}
        >
          {payback(summary.shellPaybackYear)}
        </div>
        <p className="card__sub">{t("card.shellPaybackSub")}</p>
      </div>

      <div className="card card--csp">
        <p className="card__label">{t("card.cspPayback")}</p>
        <div
          className={`card__value tnum ${
            summary.cspPaybackYear === null ? "is-null" : ""
          }`}
        >
          {payback(summary.cspPaybackYear)}
        </div>
        <p className="card__sub">{t("card.cspPaybackSub")}</p>
      </div>

      <div className="card card--shell">
        <p className="card__label">{t("card.shellRoi")}</p>
        <RoiValue pct={summary.shellROIAtHorizonPct} />
        <p className="card__sub">
          {t("card.roiSub", {
            year: inputs.horizonYears,
            pct: fmtPct(summary.shellROIAtLeaseEndPct),
          })}
        </p>
      </div>

      <div className="card card--csp">
        <p className="card__label">{t("card.cspRoi")}</p>
        <RoiValue pct={summary.cspROIAtHorizonPct} />
        <p className="card__sub">
          {t("card.roiSub", {
            year: inputs.horizonYears,
            pct: fmtPct(summary.cspROIAtLeaseEndPct),
          })}
        </p>
      </div>

      <div className="card card--shell">
        <p className="card__label">{t("card.shellAnnRoi")}</p>
        <div
          className={`card__value tnum ${
            summary.shellAnnualizedROIAtLeaseEndPct < 0 ? "is-negative" : ""
          }`}
        >
          {summary.shellAnnualizedROIAtLeaseEndPct > 0 ? "+" : ""}
          {fmtPct(summary.shellAnnualizedROIAtLeaseEndPct, 1)}
          <span className="card__unit">{t("unit.perYear")}</span>
        </div>
        <p className="card__sub">
          {t("card.annRoiSub", { year: fmtYearValue(summary.leaseEndYear) })}
        </p>
      </div>

      <div className="card card--csp">
        <p className="card__label">{t("card.cspAnnRoi")}</p>
        <div
          className={`card__value tnum ${
            summary.cspAnnualizedROIAtLeaseEndPct < 0 ? "is-negative" : ""
          }`}
        >
          {summary.cspAnnualizedROIAtLeaseEndPct > 0 ? "+" : ""}
          {fmtPct(summary.cspAnnualizedROIAtLeaseEndPct, 1)}
          <span className="card__unit">{t("unit.perYear")}</span>
        </div>
        <p className="card__sub">
          {t("card.annRoiSub", { year: fmtYearValue(summary.leaseEndYear) })}
        </p>
      </div>
    </div>
  );
}
