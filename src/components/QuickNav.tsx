import { useEffect, useState } from "react";
import { useI18n, type StringKey } from "../i18n";

interface NavItem {
  id: string;
  num: string;
  key: StringKey;
  /** Section leads into one of the live model bands — flagged with a glyph. */
  interactive?: boolean;
}

/** Mini bar-chart glyph. Bars stay legible at 12px where a line would not. */
function ChartGlyph() {
  return (
    <svg
      className="quicknav__glyph"
      viewBox="0 0 12 12"
      width="12"
      height="12"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="0.5" y="7" width="3" height="5" rx="1" />
      <rect x="4.5" y="4" width="3" height="8" rx="1" />
      <rect x="8.5" y="1" width="3" height="11" rx="1" />
    </svg>
  );
}

/**
 * Section anchors, in document order. `04` and `06` point at their prose
 * lead-ins rather than the interactive bands themselves, so a jump lands on
 * the explanation with the model directly beneath it.
 */
export const NAV_ITEMS: NavItem[] = [
  { id: "s01", num: "01", key: "nav.section.01" },
  { id: "s02", num: "02", key: "nav.section.02" },
  { id: "s03", num: "03", key: "nav.section.03" },
  { id: "s04", num: "04", key: "nav.section.04", interactive: true },
  { id: "s05", num: "05", key: "nav.section.05" },
  { id: "s06", num: "06", key: "nav.section.06", interactive: true },
  { id: "s07", num: "07", key: "nav.section.07" },
];

/** Distance below the sticky header at which a section counts as "current". */
const PROBE_OFFSET = 150;

function useActiveSection(): string {
  const [active, setActive] = useState<string>(NAV_ITEMS[0].id);

  useEffect(() => {
    let frame = 0;

    const measure = () => {
      frame = 0;
      // The last section whose heading has passed the probe line wins. Reading
      // positions directly (rather than via IntersectionObserver) keeps the
      // rule obvious: it is whichever section you are currently reading past.
      let current = NAV_ITEMS[0].id;
      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= PROBE_OFFSET) current = item.id;
      }
      // The final sections are short enough that they may never reach the probe
      // line; at the bottom of the page, the last one is always the answer.
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) current = NAV_ITEMS[NAV_ITEMS.length - 1].id;

      setActive(current);
    };

    // Coalesce bursts of scroll events into one measurement per frame.
    const schedule = () => {
      if (frame === 0) frame = window.requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame !== 0) window.cancelAnimationFrame(frame);
    };
  }, []);

  return active;
}

/**
 * Persistent section index in the left rail. Plain anchors, so it works with
 * the keyboard, updates the URL hash, and needs no JS to navigate — the script
 * only decides which entry is highlighted.
 */
export function QuickNav() {
  const { t } = useI18n();
  const active = useActiveSection();

  return (
    <nav className="quicknav" aria-label={t("nav.onThisPage")}>
      <div className="quicknav__inner">
        <p className="quicknav__label">{t("nav.onThisPage")}</p>
        <ol className="quicknav__list">
          {NAV_ITEMS.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                className="quicknav__link"
                aria-current={active === item.id ? "true" : undefined}
              >
                <span className="quicknav__num tnum">{item.num}</span>
                <span className="quicknav__text">{t(item.key)}</span>
                {item.interactive ? (
                  <>
                    <ChartGlyph />
                    {/* The glyph carries meaning, so it needs a text equivalent. */}
                    <span className="sr-only">{t("nav.interactive")}</span>
                  </>
                ) : null}
              </a>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}
