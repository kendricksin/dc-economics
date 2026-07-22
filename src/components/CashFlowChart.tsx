import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { YearlyCashFlow } from "../lib/economics";
import { useThemeColors } from "../lib/useThemeColors";
import { fmtMoneyM } from "../lib/format";
import { useI18n } from "../i18n";

interface CashFlowChartProps {
  flows: YearlyCashFlow[];
}

interface Datum {
  label: string;
  /** True for the leading construction bucket, whatever it is called. */
  isBuild: boolean;
  shellNetCashFlow: number;
  cspNetCashFlow: number;
  platform: number;
  refresh: number;
}

interface CfTooltipProps {
  active?: boolean;
  label?: string;
  data: Datum[];
  colors: ReturnType<typeof useThemeColors>;
  labels: {
    construction: string;
    shellNet: string;
    cspNet: string;
    platform: string;
    refresh: string;
  };
}

function CfTooltip({ active, label, data, colors, labels }: CfTooltipProps) {
  if (!active || label === undefined) return null;
  const d = data.find((r) => r.label === label);
  if (!d) return null;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip__year">{d.isBuild ? labels.construction : d.label}</p>
      <div className="chart-tooltip__row" style={{ ["--dot" as string]: colors.shell }}>
        <span className="k">{labels.shellNet}</span>
        <span className="v">{fmtMoneyM(d.shellNetCashFlow)}</span>
      </div>
      <div className="chart-tooltip__row" style={{ ["--dot" as string]: colors.csp }}>
        <span className="k">{labels.cspNet}</span>
        <span className="v">{fmtMoneyM(d.cspNetCashFlow)}</span>
      </div>
      {d.platform > 0 ? (
        <div className="chart-tooltip__row" style={{ ["--dot" as string]: colors.inkMuted }}>
          <span className="k">{labels.platform}</span>
          <span className="v">{fmtMoneyM(d.platform)}</span>
        </div>
      ) : null}
      {d.refresh < 0 ? (
        <div className="chart-tooltip__row" style={{ ["--dot" as string]: colors.inkMuted }}>
          <span className="k">{labels.refresh}</span>
          <span className="v">{fmtMoneyM(d.refresh)}</span>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Grouped net-cash-flow bars per party. The leading "Build" bucket carries both
 * parties' construction-period capex; the operating years (Y1, Y2, …) surface the
 * refresh-capex dips in the CSP series. A 2px surface gap separates adjacent bars.
 */
export function CashFlowChart({ flows }: CashFlowChartProps) {
  const colors = useThemeColors();
  const { t } = useI18n();

  const buildRows = flows.filter((f) => f.phase === "construction");
  const opRows = flows.filter((f) => f.phase === "operations");

  const data: Datum[] = [
    {
      label: t("axis.build"),
      isBuild: true,
      shellNetCashFlow: buildRows.reduce((s, f) => s + f.shellNetCashFlow, 0),
      cspNetCashFlow: buildRows.reduce((s, f) => s + f.cspNetCashFlow, 0),
      platform: 0,
      refresh: 0,
    },
    ...opRows.map((f) => ({
      label: t("axis.opYear", { n: f.operatingYear }),
      isBuild: false,
      shellNetCashFlow: f.shellNetCashFlow,
      cspNetCashFlow: f.cspNetCashFlow,
      platform: f.cspPlatformRevenue,
      refresh: Math.min(0, f.cspCapexOutlay),
    })),
  ];

  const tooltipLabels = {
    construction: t("tooltip.construction"),
    shellNet: t("tooltip.shellNet"),
    cspNet: t("tooltip.cspNet"),
    platform: t("tooltip.ofWhichPlatform"),
    refresh: t("tooltip.ofWhichRefresh"),
  };

  return (
    <div className="panel">
      <div className="panel__head">
        <div>
          <h3 className="panel__title">{t("chart.cf.title")}</h3>
          <p className="panel__hint">{t("chart.cf.hint")}</p>
        </div>
        <div className="legend">
          <span className="legend__item">
            <span
              className="legend__mark"
              style={{ background: colors.shell, height: 10, width: 10, borderRadius: 2 }}
            />
            {t("legend.shellProvider")}
          </span>
          <span className="legend__item">
            <span
              className="legend__mark"
              style={{ background: colors.csp, height: 10, width: 10, borderRadius: 2 }}
            />
            {t("legend.csp")}
          </span>
        </div>
      </div>

      <div className="panel__chart">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={data} margin={{ top: 8, right: 18, bottom: 6, left: 4 }} barGap={2}>
            <CartesianGrid stroke={colors.grid} vertical={false} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={{ stroke: colors.border }}
              tickMargin={8}
              interval="preserveStartEnd"
              minTickGap={14}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={52}
              tickMargin={6}
              tickFormatter={(v: number) =>
                Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(1)}B` : `${v}`
              }
            />
            <ReferenceLine y={0} stroke={colors.border} strokeWidth={1.5} />
            <Tooltip
              cursor={{ fill: colors.grid, opacity: 0.5 }}
              content={
                <CfTooltip data={data} colors={colors} labels={tooltipLabels} />
              }
            />
            <Bar dataKey="shellNetCashFlow" fill={colors.shell} radius={[3, 3, 0, 0]} maxBarSize={22}>
              {data.map((d) => (
                <Cell key={d.label} fill={colors.shell} />
              ))}
            </Bar>
            <Bar dataKey="cspNetCashFlow" fill={colors.csp} radius={[3, 3, 0, 0]} maxBarSize={22}>
              {data.map((d) => (
                <Cell key={d.label} fill={colors.csp} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
