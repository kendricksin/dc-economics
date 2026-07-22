import { useState } from "react";
import type { ProjectInputs } from "../lib/economics";
import { Slider } from "./Slider";
import { useI18n } from "../i18n";

interface ControlsProps {
  inputs: ProjectInputs;
  onChange: (patch: Partial<ProjectInputs>) => void;
}

type DotKind = "shared" | "shell" | "csp" | "scenario";

function GroupLegend({ kind, children }: { kind: DotKind; children: string }) {
  return (
    <div className="control-group__legend">
      <span className={`dot dot--${kind}`} aria-hidden="true" />
      {children}
    </div>
  );
}

/** Grouped input controls (spec §5): Shared / Shell provider / CSP / Scenario. */
export function Controls({ inputs, onChange }: ControlsProps) {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const { t } = useI18n();

  return (
    <div>
      <div className="control-group">
        <GroupLegend kind="shared">{t("group.shared")}</GroupLegend>
        <div className="control-group__body">
          <Slider
            id="capacityMW"
            label={t("slider.capacity")}
            value={inputs.capacityMW}
            min={10}
            max={500}
            step={5}
            unit={t("unit.mw")}
            onChange={(v) => onChange({ capacityMW: v })}
          />
          <Slider
            id="constructionMonths"
            label={t("slider.constructionMonths")}
            value={inputs.constructionMonths}
            min={3}
            max={48}
            step={1}
            unit={t("unit.monthsToCod")}
            format={(v) => `${v} (${(v / 12).toFixed(2)} ${t("unit.yearShort")})`}
            onChange={(v) => onChange({ constructionMonths: v })}
          />
        </div>
      </div>

      <div className="control-group">
        <GroupLegend kind="shell">{t("group.shell")}</GroupLegend>
        <div className="control-group__body">
          <Slider
            id="shellCapexPerMW"
            label={t("slider.shellCapex")}
            value={inputs.shellCapexPerMW}
            min={5}
            max={25}
            step={0.5}
            unit={t("unit.mPerMw")}
            onChange={(v) => onChange({ shellCapexPerMW: v })}
          />
          <Slider
            id="baseRentPerMW"
            label={t("slider.baseRent")}
            value={inputs.baseRentPerMW}
            min={0.5}
            max={3}
            step={0.1}
            unit={t("unit.mPerMwYr")}
            format={(v) => v.toFixed(1)}
            onChange={(v) => onChange({ baseRentPerMW: v })}
          />
          <Slider
            id="rentEscalatorPct"
            label={t("slider.rentEscalator")}
            value={inputs.rentEscalatorPct}
            min={0}
            max={5}
            step={0.5}
            unit={t("unit.pctPerYr")}
            format={(v) => v.toFixed(1)}
            onChange={(v) => onChange({ rentEscalatorPct: v })}
          />
          <Slider
            id="leaseTermYears"
            label={t("slider.leaseTerm")}
            value={inputs.leaseTermYears}
            min={5}
            max={25}
            step={1}
            unit={t("unit.years")}
            onChange={(v) => onChange({ leaseTermYears: v })}
          />
        </div>
      </div>

      <div className="control-group">
        <GroupLegend kind="csp">{t("group.csp")}</GroupLegend>
        <div className="control-group__body">
          <Slider
            id="itCapexPerMW"
            label={t("slider.itCapex")}
            value={inputs.itCapexPerMW}
            min={10}
            max={45}
            step={1}
            unit={t("unit.mPerMw")}
            onChange={(v) => onChange({ itCapexPerMW: v })}
          />
          <Slider
            id="computeRevenuePerMW"
            label={t("slider.computeRevenue")}
            value={inputs.computeRevenuePerMW}
            min={1}
            max={20}
            step={0.5}
            unit={t("unit.mPerMwYr")}
            format={(v) => v.toFixed(1)}
            onChange={(v) => onChange({ computeRevenuePerMW: v })}
          />
          <Slider
            id="platformRevenuePctOfInfra"
            label={t("slider.platformRevenue")}
            value={inputs.platformRevenuePctOfInfra}
            min={50}
            max={500}
            step={10}
            unit={t("unit.pctOfInfra")}
            onChange={(v) => onChange({ platformRevenuePctOfInfra: v })}
          />
          <Slider
            id="opexPctOfRevenue"
            label={t("slider.opexPct")}
            value={inputs.opexPctOfRevenue}
            min={10}
            max={50}
            step={5}
            unit={t("unit.pctOfRev")}
            onChange={(v) => onChange({ opexPctOfRevenue: v })}
          />
          <Slider
            id="refreshCycleYears"
            label={t("slider.refreshCycle")}
            value={inputs.refreshCycleYears}
            min={2}
            max={8}
            step={1}
            unit={t("unit.years")}
            onChange={(v) => onChange({ refreshCycleYears: v })}
          />
        </div>
      </div>

      <div className="control-group control-group--collapsible" data-open={advancedOpen}>
        <button
          type="button"
          className="control-group__legend"
          aria-expanded={advancedOpen}
          onClick={() => setAdvancedOpen((o) => !o)}
        >
          <span className="dot dot--csp" aria-hidden="true" />
          {t("group.advanced")}
          <span className="chevron" aria-hidden="true">
            ▾
          </span>
        </button>
        <div className="control-group__body">
          <Slider
            id="refreshCapexPct"
            label={t("slider.refreshCapexPct")}
            value={inputs.refreshCapexPct}
            min={30}
            max={100}
            step={5}
            unit={t("unit.pct")}
            onChange={(v) => onChange({ refreshCapexPct: v })}
          />
        </div>
      </div>

      <div className="control-group">
        <GroupLegend kind="scenario">{t("group.scenario")}</GroupLegend>
        <div className="control-group__body">
          <Slider
            id="horizonYears"
            label={t("slider.horizon")}
            value={inputs.horizonYears}
            min={10}
            max={30}
            step={1}
            unit={t("unit.years")}
            onChange={(v) => onChange({ horizonYears: v })}
          />

          <div className="slider">
            <div className="slider__top">
              <span className="slider__label" id="postlease-label">
                {t("slider.postLease")}
              </span>
            </div>
            <div className="segmented" role="group" aria-labelledby="postlease-label">
              <button
                type="button"
                aria-pressed={inputs.postLeaseScenario === "withdraw"}
                onClick={() => onChange({ postLeaseScenario: "withdraw" })}
              >
                {t("postLease.withdraw")}
              </button>
              <button
                type="button"
                aria-pressed={inputs.postLeaseScenario === "extend"}
                onClick={() => onChange({ postLeaseScenario: "extend" })}
              >
                {t("postLease.extend")}
              </button>
            </div>
          </div>

          {inputs.postLeaseScenario === "extend" ? (
            <Slider
              id="postLeaseRentDeltaPct"
              label={t("slider.rentReset")}
              value={inputs.postLeaseRentDeltaPct}
              min={-10}
              max={30}
              step={1}
              unit={t("unit.pct")}
              format={(v) => (v > 0 ? `+${v}` : String(v))}
              onChange={(v) => onChange({ postLeaseRentDeltaPct: v })}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
