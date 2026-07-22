import { useEffect, useState } from "react";

const VARS = {
  shell: "--series-shell",
  csp: "--series-csp",
  grid: "--grid",
  zero: "--zero-line",
  ink: "--ink",
  inkMuted: "--ink-muted",
  border: "--border-strong",
  navy: "--brand-navy-600",
} as const;

export type ThemeColors = Record<keyof typeof VARS, string>;

function read(): ThemeColors {
  const cs = getComputedStyle(document.documentElement);
  const out = {} as ThemeColors;
  (Object.keys(VARS) as (keyof typeof VARS)[]).forEach((k) => {
    out[k] = cs.getPropertyValue(VARS[k]).trim() || "#888";
  });
  return out;
}

/**
 * Resolve the chart-relevant CSS custom properties to concrete color strings.
 * SVG presentation attributes (stroke/fill) don't resolve var(), so Recharts
 * needs computed values — re-read whenever the theme changes (toggle or OS).
 */
export function useThemeColors(): ThemeColors {
  const [colors, setColors] = useState<ThemeColors>(() =>
    typeof document === "undefined"
      ? ({} as ThemeColors)
      : read(),
  );

  useEffect(() => {
    const update = () => setColors(read());
    update();

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", update);

    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => {
      mq.removeEventListener("change", update);
      observer.disconnect();
    };
  }, []);

  return colors;
}
