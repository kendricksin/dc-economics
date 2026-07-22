// Display formatters. Money is in $M; large values roll up to $B for readability.

export function fmtMoneyM(m: number): string {
  const abs = Math.abs(m);
  if (abs >= 1000) return `$${(m / 1000).toFixed(2)}B`;
  if (abs >= 100) return `$${m.toFixed(0)}M`;
  return `$${m.toFixed(1)}M`;
}

export function fmtSignedMoneyM(m: number): string {
  const s = fmtMoneyM(Math.abs(m));
  if (m > 0.0001) return `+${s}`;
  if (m < -0.0001) return `−${s}`;
  return s;
}

export function fmtPct(v: number, digits = 0): string {
  return `${v.toFixed(digits)}%`;
}

/** `unit` is supplied by the caller (`t("unit.pts")`) so this stays language-free. */
export function fmtSignedPts(v: number, unit: string, digits = 1): string {
  const s = Math.abs(v).toFixed(digits);
  if (v > 0.05) return `+${s} ${unit}`;
  if (v < -0.05) return `−${s} ${unit}`;
  return `±0 ${unit}`;
}

/**
 * Decimal calendar year as a bare number — one decimal unless effectively
 * whole. Callers wrap it with `t("year.n", { n })`; a null payback year is
 * rendered as `t("year.notReached")`.
 */
export function fmtYearValue(y: number): string {
  const rounded = Math.round(y * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}
