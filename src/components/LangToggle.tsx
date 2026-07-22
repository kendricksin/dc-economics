import { useI18n, type Lang } from "../i18n";

const OPTIONS: { code: Lang; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "th", label: "ไทย" },
];

/** EN / ไทย switch in the site header. Reuses the `.segmented` control style. */
export function LangToggle() {
  const { lang, setLang, t } = useI18n();

  return (
    <div
      className="segmented segmented--compact"
      role="group"
      aria-label={t("nav.lang.label")}
    >
      {OPTIONS.map((o) => (
        <button
          key={o.code}
          type="button"
          lang={o.code}
          aria-pressed={lang === o.code}
          onClick={() => setLang(o.code)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
