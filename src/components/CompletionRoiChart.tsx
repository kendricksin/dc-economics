import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CompletionRoiPoint } from "../lib/economics";
import { useThemeColors } from "../lib/useThemeColors";
import { fmtPct } from "../lib/format";
import { useI18n } from "../i18n";

interface CompletionRoiChartProps {
  series: CompletionRoiPoint[];
  /** Whether a completion variance exists; when 0 the scenario == on-time. */
  hasScenario: boolean;
}

interface TipLabels {
  year: (n: number) => string;
  shell: string;
  csp: string;
  onTimeSuffix: string;
  scenarioSuffix: string;
}

interface TipProps {
  active?: boolean;
  label?: number | string;
  series: CompletionRoiPoint[];
  hasScenario: boolean;
  colors: ReturnType<typeof useThemeColors>;
  labels: TipLabels;
}

function Tip({ active, label, series, hasScenario, colors, labels }: TipProps) {
  if (!active || label === undefined) return null;
  const row = series.find((r) => r.operatingYear === Number(label));
  if (!row) return null;
  // With no variance the two curves coincide, so the on-time qualifier is noise.
  const onTime = hasScenario ? ` · ${labels.onTimeSuffix}` : "";
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip__year">{labels.year(row.operatingYear)}</p>
      <div className="chart-tooltip__row" style={{ ["--dot" as string]: colors.shell }}>
        <span className="k">
          {labels.shell}
          {onTime}
        </span>
        <span className="v">{fmtPct(row.shellOnTimeRoiPct, 0)}</span>
      </div>
      {hasScenario ? (
        <div className="chart-tooltip__row" style={{ ["--dot" as string]: colors.shell }}>
          <span className="k">
            {labels.shell} · {labels.scenarioSuffix}
          </span>
          <span className="v">{fmtPct(row.shellScenarioRoiPct, 0)}</span>
        </div>
      ) : null}
      <div className="chart-tooltip__row" style={{ ["--dot" as string]: colors.csp }}>
        <span className="k">
          {labels.csp}
          {onTime}
        </span>
        <span className="v">{fmtPct(row.cspOnTimeRoiPct, 0)}</span>
      </div>
      {hasScenario ? (
        <div className="chart-tooltip__row" style={{ ["--dot" as string]: colors.csp }}>
          <span className="k">
            {labels.csp} · {labels.scenarioSuffix}
          </span>
          <span className="v">{fmtPct(row.cspScenarioRoiPct, 0)}</span>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Cumulative ROI over operating years (post-COD) for both parties, comparing the
 * on-time build against the current completion scenario. Solid = on-time,
 * dashed = scenario; colour carries the party (secondary encoding, CVD-safe).
 */
export function CompletionRoiChart({ series, hasScenario }: CompletionRoiChartProps) {
  const colors = useThemeColors();
  const { t } = useI18n();

  const last = series[series.length - 1];
  const trend = last
    ? t("chart.croi.aria", {
        year: last.operatingYear,
        shell: fmtPct(hasScenario ? last.shellScenarioRoiPct : last.shellOnTimeRoiPct),
        csp: fmtPct(hasScenario ? last.cspScenarioRoiPct : last.cspOnTimeRoiPct),
      })
    : "";

  const tipLabels: TipLabels = {
    year: (n) => t("tooltip.yearAfterCod", { n }),
    shell: t("legend.shell"),
    csp: t("legend.csp"),
    onTimeSuffix: t("tooltip.onTimeSuffix"),
    scenarioSuffix: t("tooltip.scenarioSuffix"),
  };

  return (
    <div className="panel">
      <div className="panel__head">
        <div>
          <h3 className="panel__title">{t("chart.croi.title")}</h3>
          <p className="panel__hint">{t("chart.croi.hint")}</p>
        </div>
        <div className="legend" role="img" aria-label={trend}>
          <span className="legend__item">
            <span className="legend__mark" style={{ background: colors.shell }} />
            {t("legend.shell")}
          </span>
          <span className="legend__item">
            <span className="legend__mark" style={{ background: colors.csp }} />
            {t("legend.csp")}
          </span>
          {hasScenario ? (
            <span className="legend__item" style={{ color: colors.inkMuted }}>
              <span
                className="legend__mark legend__mark--dashed"
                style={{ color: colors.inkMuted }}
              />
              {t("legend.scenario")}
            </span>
          ) : null}
        </div>
      </div>

      <div className="panel__chart">
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={series} margin={{ top: 10, right: 18, bottom: 6, left: 4 }}>
            <CartesianGrid stroke={colors.grid} vertical={false} />
            <XAxis
              dataKey="operatingYear"
              tickLine={false}
              axisLine={{ stroke: colors.border }}
              tickMargin={8}
              interval="preserveStartEnd"
              minTickGap={18}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={42}
              tickMargin={6}
              tickFormatter={(v: number) => `${v}%`}
            />
            <ReferenceLine
              y={0}
              stroke={colors.zero}
              strokeWidth={1.5}
              ifOverflow="extendDomain"
            />
            <Tooltip
              cursor={{ stroke: colors.border, strokeWidth: 1 }}
              content={
                <Tip
                  series={series}
                  hasScenario={hasScenario}
                  colors={colors}
                  labels={tipLabels}
                />
              }
            />

            <Line
              type="monotone"
              dataKey="shellOnTimeRoiPct"
              stroke={colors.shell}
              strokeWidth={2.5}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="cspOnTimeRoiPct"
              stroke={colors.csp}
              strokeWidth={2.5}
              dot={false}
              isAnimationActive={false}
            />
            {hasScenario ? (
              <>
                <Line
                  type="monotone"
                  dataKey="shellScenarioRoiPct"
                  stroke={colors.shell}
                  strokeWidth={2.5}
                  strokeDasharray="5 4"
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="cspScenarioRoiPct"
                  stroke={colors.csp}
                  strokeWidth={2.5}
                  strokeDasharray="5 4"
                  dot={false}
                  isAnimationActive={false}
                />
              </>
            ) : null}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
