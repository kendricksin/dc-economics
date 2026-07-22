import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ProjectInputs, YearlyCashFlow } from "../lib/economics";
import { useThemeColors } from "../lib/useThemeColors";
import { fmtPct, fmtYearValue } from "../lib/format";
import { useI18n } from "../i18n";

interface RoiChartProps {
  flows: YearlyCashFlow[];
  inputs: ProjectInputs;
}

interface Row {
  year: number;
  shellSolid: number | null;
  shellDash: number | null;
  cspSolid: number | null;
  cspDash: number | null;
  shellROIPct: number;
  cspROIPct: number;
}

function buildRows(flows: YearlyCashFlow[], inputs: ProjectInputs): Row[] {
  const extend = inputs.postLeaseScenario === "extend";
  const leaseEnd = inputs.constructionMonths / 12 + inputs.leaseTermYears;
  return flows.map((f) => {
    // Under "extend" the post-lease continuation is dashed (a counterfactual);
    // the two segments share the lease-end point so the line stays connected.
    const inSolid = !extend || f.year <= leaseEnd;
    const inDash = extend && f.year >= leaseEnd;
    return {
      year: f.year,
      shellSolid: inSolid ? f.shellROIPct : null,
      shellDash: inDash ? f.shellROIPct : null,
      cspSolid: inSolid ? f.cspROIPct : null,
      cspDash: inDash ? f.cspROIPct : null,
      shellROIPct: f.shellROIPct,
      cspROIPct: f.cspROIPct,
    };
  });
}

interface TooltipProps {
  active?: boolean;
  label?: number | string;
  colors: ReturnType<typeof useThemeColors>;
  rows: Row[];
  labels: { year: (y: number) => string; shell: string; csp: string };
}

function RoiTooltip({ active, label, colors, rows, labels }: TooltipProps) {
  if (!active || label === undefined) return null;
  const row = rows.find((r) => r.year === Number(label));
  if (!row) return null;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip__year">{labels.year(row.year)}</p>
      <div className="chart-tooltip__row" style={{ ["--dot" as string]: colors.shell }}>
        <span className="k">{labels.shell}</span>
        <span className="v">{fmtPct(row.shellROIPct, 0)}</span>
      </div>
      <div className="chart-tooltip__row" style={{ ["--dot" as string]: colors.csp }}>
        <span className="k">{labels.csp}</span>
        <span className="v">{fmtPct(row.cspROIPct, 0)}</span>
      </div>
    </div>
  );
}

export function RoiChart({ flows, inputs }: RoiChartProps) {
  const colors = useThemeColors();
  const { t } = useI18n();
  const [showTable, setShowTable] = useState(false);
  const rows = useMemo(() => buildRows(flows, inputs), [flows, inputs]);
  const extend = inputs.postLeaseScenario === "extend";

  const cod = inputs.constructionMonths / 12;
  const leaseEnd = cod + inputs.leaseTermYears;
  const last = flows[flows.length - 1];
  const trend = t("chart.roi.aria", {
    horizon: inputs.horizonYears,
    months: inputs.constructionMonths,
    shell: fmtPct(last.shellROIPct),
    csp: fmtPct(last.cspROIPct),
    leaseEnd: leaseEnd.toFixed(1),
  });

  const tooltipLabels = {
    year: (y: number) => t("year.n", { n: fmtYearValue(y) }),
    shell: t("legend.shellProvider"),
    csp: t("legend.csp"),
  };

  return (
    <div className="panel">
      <div className="panel__head">
        <div>
          <h3 className="panel__title">{t("chart.roi.title")}</h3>
          <p className="panel__hint">{t("chart.roi.hint")}</p>
        </div>
        <div className="legend" role="img" aria-label={trend}>
          <span className="legend__item">
            <span className="legend__mark" style={{ background: colors.shell }} />
            {t("legend.shellProvider")}
          </span>
          <span className="legend__item">
            <span className="legend__mark" style={{ background: colors.csp }} />
            {t("legend.csp")}
          </span>
          {extend ? (
            <span className="legend__item" style={{ color: colors.inkMuted }}>
              <span
                className="legend__mark legend__mark--dashed"
                style={{ color: colors.inkMuted }}
              />
              {t("legend.postLease")}
            </span>
          ) : null}
        </div>
      </div>

      <div className="panel__chart">
        <ResponsiveContainer width="100%" height={340}>
          <LineChart data={rows} margin={{ top: 10, right: 18, bottom: 6, left: 4 }}>
            <CartesianGrid stroke={colors.grid} strokeDasharray="0" vertical={false} />
            <XAxis
              dataKey="year"
              type="number"
              domain={[0, Math.ceil(inputs.horizonYears)]}
              allowDecimals={false}
              tickLine={false}
              axisLine={{ stroke: colors.border }}
              tickMargin={8}
              minTickGap={20}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={6}
              width={52}
              tickFormatter={(v: number) => `${v}%`}
            />
            {/* Construction period: shaded band from groundbreaking to COD. */}
            <ReferenceArea
              x1={0}
              x2={cod}
              fill={colors.inkMuted}
              fillOpacity={0.08}
              ifOverflow="extendDomain"
              label={{
                value: t("chart.ref.construction"),
                position: "insideTop",
                fill: colors.inkMuted,
                fontSize: 11,
              }}
            />
            {/* Commercial-operation date — rent & revenue begin. */}
            <ReferenceLine
              x={cod}
              stroke={colors.inkMuted}
              strokeWidth={1.5}
              label={{
                value: t("chart.ref.cod"),
                position: "insideBottomLeft",
                fill: colors.inkMuted,
                fontSize: 11,
              }}
            />
            {/* Breakeven reference — emphasized (spec §6.2). */}
            <ReferenceLine
              y={0}
              stroke={colors.zero}
              strokeWidth={1.5}
              ifOverflow="extendDomain"
            />
            {/* Lease expiry marker (leaseTerm years after COD). */}
            <ReferenceLine
              x={leaseEnd}
              stroke={colors.navy}
              strokeDasharray="4 4"
              strokeWidth={1.5}
              label={{
                value: t("chart.ref.leaseExpiry"),
                position: "insideTopRight",
                fill: colors.inkMuted,
                fontSize: 11,
              }}
            />
            <Tooltip
              cursor={{ stroke: colors.border, strokeWidth: 1 }}
              content={
                <RoiTooltip colors={colors} rows={rows} labels={tooltipLabels} />
              }
            />

            <Line
              type="monotone"
              dataKey="shellSolid"
              stroke={colors.shell}
              strokeWidth={2.5}
              dot={false}
              connectNulls={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="cspSolid"
              stroke={colors.csp}
              strokeWidth={2.5}
              dot={false}
              connectNulls={false}
              isAnimationActive={false}
            />
            {extend ? (
              <>
                <Line
                  type="monotone"
                  dataKey="shellDash"
                  stroke={colors.shell}
                  strokeWidth={2.5}
                  strokeDasharray="5 4"
                  dot={false}
                  connectNulls={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="cspDash"
                  stroke={colors.csp}
                  strokeWidth={2.5}
                  strokeDasharray="5 4"
                  dot={false}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              </>
            ) : null}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <button
        type="button"
        className="link-btn"
        aria-expanded={showTable}
        onClick={() => setShowTable((s) => !s)}
        style={{ margin: "4px 0 10px" }}
      >
        {showTable ? t("table.hide") : t("table.show")}
      </button>

      {showTable ? (
        <div className="data-table-wrap">
          <table className="data-table">
            <caption className="sr-only">{trend}</caption>
            <thead>
              <tr>
                <th scope="col">{t("table.year")}</th>
                <th scope="col">{t("table.phase")}</th>
                <th scope="col">{t("table.shellRoi")}</th>
                <th scope="col">{t("table.cspRoi")}</th>
              </tr>
            </thead>
            <tbody>
              {flows.map((f) => (
                <tr key={f.year}>
                  <td>{f.year.toFixed(1)}</td>
                  <td>
                    {f.phase === "operations"
                      ? t("phase.op", { n: f.operatingYear })
                      : t("phase.build")}
                  </td>
                  <td className="num">{fmtPct(f.shellROIPct)}</td>
                  <td className="num">{fmtPct(f.cspROIPct)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
