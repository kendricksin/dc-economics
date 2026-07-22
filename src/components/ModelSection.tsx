import { useMemo } from "react";
import type { ProjectInputs } from "../lib/economics";
import { computeSummary, computeYearlyCashFlows } from "../lib/economics";
import { Controls } from "./Controls";
import { SummaryCards } from "./SummaryCards";
import { RoiChart } from "./RoiChart";
import { CashFlowChart } from "./CashFlowChart";
import { useI18n } from "../i18n";

interface ModelSectionProps {
  inputs: ProjectInputs;
  onChange: (patch: Partial<ProjectInputs>) => void;
}

/** The full-width interactive band: controls left, live outputs right. */
export function ModelSection({ inputs, onChange }: ModelSectionProps) {
  const flows = useMemo(() => computeYearlyCashFlows(inputs), [inputs]);
  const summary = useMemo(() => computeSummary(inputs, flows), [inputs, flows]);
  const { t } = useI18n();

  return (
    <div className="model" id="model">
      <div className="model__head">
        <h3 className="model__title">{t("model.title")}</h3>
        <p className="model__disclaimer">{t("model.disclaimer")}</p>
      </div>

      <div className="model__grid">
        <div className="model__controls">
          <Controls inputs={inputs} onChange={onChange} />
        </div>

        <div className="output">
          <SummaryCards summary={summary} inputs={inputs} />
          <RoiChart flows={flows} inputs={inputs} />
          <CashFlowChart flows={flows} />
        </div>
      </div>
    </div>
  );
}
