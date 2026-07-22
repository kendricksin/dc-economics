import { useEffect, useState } from "react";
import { DEFAULT_INPUTS, type ProjectInputs } from "./lib/economics";
import { ModelSection } from "./components/ModelSection";
import { CompletionSection } from "./components/CompletionSection";
import { DisclaimerBanner } from "./components/DisclaimerBanner";
import { LangToggle } from "./components/LangToggle";
import { QuickNav } from "./components/QuickNav";
import { useI18n } from "./i18n";

type Theme = "light" | "dark";

function getInitialTheme(): Theme {
  const stored = localStorage.getItem("dc-theme");
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("dc-theme", theme);
  }, [theme]);
  return [theme, () => setTheme((t) => (t === "dark" ? "light" : "dark"))];
}

/**
 * Brand-free header mark: the two overlapping party blocks the whole report is
 * about — shell (navy) behind, compute (green) in front.
 */
function SiteMark() {
  return (
    <svg
      className="site-header__mark"
      viewBox="0 0 32 32"
      width="28"
      height="28"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="2" y="8" width="18" height="18" rx="3" fill="var(--series-shell)" />
      <rect
        x="12"
        y="4"
        width="18"
        height="18"
        rx="3"
        fill="var(--series-csp)"
        fillOpacity="0.9"
      />
    </svg>
  );
}

export function App() {
  const [theme, toggleTheme] = useTheme();
  const { t, report } = useI18n();
  const [inputs, setInputs] = useState<ProjectInputs>(DEFAULT_INPUTS);
  const patch = (p: Partial<ProjectInputs>) => setInputs((prev) => ({ ...prev, ...p }));

  return (
    <>
      <header className="site-header">
        <div className="site-header__inner">
          <SiteMark />
          <span className="site-header__tag">{t("nav.title")}</span>
          <span className="site-header__spacer" />
          <LangToggle />
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? t("nav.theme.toLight") : t("nav.theme.toDark")
            }
          >
            {theme === "dark" ? `☀ ${t("nav.theme.light")}` : `☾ ${t("nav.theme.dark")}`}
          </button>
        </div>
      </header>

      <main className="page">
        <QuickNav />

        <div className="page__content">
          <section className="hero">
            <p className="hero__eyebrow">{report.heroEyebrow}</p>
            <h1 className="hero__title">{report.heroTitle}</h1>
            <p className="hero__lede">{report.heroLede}</p>
            <div className="hero__parties">
              <span className="party-chip">
                <span className="swatch swatch--shell" aria-hidden="true" />
                {t("hero.chip.shell")} <small>{t("hero.chip.shellSub")}</small>
              </span>
              <span className="party-chip">
                <span className="swatch swatch--csp" aria-hidden="true" />
                {t("hero.chip.csp")} <small>{t("hero.chip.cspSub")}</small>
              </span>
            </div>
          </section>

          <DisclaimerBanner />

          <article className="prose">
            <section className="section" id="s01">
              <span className="section__num">01</span>
              <h2 className="section__title">{report.s01Title}</h2>
              {report.s01Body}
              <div className="callout">
                <p className="callout__label">{report.s01CalloutLabel}</p>
                <p>{report.s01CalloutBody}</p>
              </div>
            </section>

            <section className="section" id="s02">
              <span className="section__num">02</span>
              <h2 className="section__title">{report.s02Title}</h2>
              {report.s02Body}
            </section>

            <section className="section" id="s03">
              <span className="section__num">03</span>
              <h2 className="section__title">{report.s03Title}</h2>
              {report.s03Body}
              <div className="callout">
                <p className="callout__label">{report.s03CalloutLabel}</p>
                <p>{report.s03CalloutBody}</p>
              </div>
            </section>

            <section className="section" id="s04">
              <span className="section__num">04</span>
              <h2 className="section__title">{report.s04Title}</h2>
              {report.s04Body}
            </section>
          </article>

          <ModelSection inputs={inputs} onChange={patch} />

          <article className="prose">
            <section className="section" id="s05">
              <span className="section__num">05</span>
              <h2 className="section__title">{report.s05Title}</h2>
              {report.s05Body}
            </section>

            <section className="section" id="s06">
              <span className="section__num">06</span>
              <h2 className="section__title">{report.s06Title}</h2>
              {report.s06Body}
            </section>
          </article>

          <CompletionSection inputs={inputs} />

          <article className="prose">
            <section className="section" id="s07">
              <span className="section__num">07</span>
              <h2 className="section__title">{report.s07Title}</h2>
              {report.s07Body}
            </section>
          </article>

          <footer className="site-footer">
            <p>{t("footer.1")}</p>
            <p>{t("footer.2")}</p>
            <p>{t("footer.3")}</p>
            <p>{t("footer.4")}</p>
            <p>{t("footer.5")}</p>
            <p className="site-footer__version">{t("footer.version")}</p>
          </footer>
        </div>
      </main>
    </>
  );
}
