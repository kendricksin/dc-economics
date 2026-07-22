import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { en, type StringKey } from "./strings.en";
import { th } from "./strings.th";
import type { ReportCopy } from "./report";
import { reportEn } from "./report.en";
import { reportTh } from "./report.th";

export type Lang = "en" | "th";
export type { StringKey } from "./strings.en";

const STORAGE_KEY = "dc-lang";

const TABLES: Record<Lang, Record<StringKey, string>> = { en, th };
const REPORTS: Record<Lang, ReportCopy> = { en: reportEn, th: reportTh };

type Vars = Record<string, string | number>;

/** `{name}` substitution only — no plurals, no dates, no ICU. */
function interpolate(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in vars ? String(vars[key]) : match,
  );
}

function getInitialLang(): Lang {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "en" || stored === "th") return stored;
  return navigator.language?.toLowerCase().startsWith("th") ? "th" : "en";
}

interface I18nValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: StringKey, vars?: Vars) => string;
  report: ReportCopy;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(getInitialLang);

  useEffect(() => {
    // `lang` drives font fallback + screen-reader pronunciation; `data-lang`
    // is the CSS hook for the Thai line-height / wrapping adjustments.
    document.documentElement.lang = lang;
    document.documentElement.setAttribute("data-lang", lang);
    localStorage.setItem(STORAGE_KEY, lang);
  }, [lang]);

  const t = useCallback(
    (key: StringKey, vars?: Vars) => interpolate(TABLES[lang][key], vars),
    [lang],
  );

  const value = useMemo<I18nValue>(
    () => ({ lang, setLang, t, report: REPORTS[lang] }),
    [lang, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}
