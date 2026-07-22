import { useI18n } from "../i18n";

/**
 * Non-dismissible notice under the hero. The page is publicly hosted, so the
 * "illustrative, not advice" framing has to be visible before the model is,
 * not buried in the footer.
 */
export function DisclaimerBanner() {
  const { t } = useI18n();

  return (
    <aside className="disclaimer-banner" role="note">
      <p className="disclaimer-banner__label">{t("disclaimer.label")}</p>
      <ul className="disclaimer-banner__list">
        <li>{t("disclaimer.1")}</li>
        <li>{t("disclaimer.2")}</li>
        <li>{t("disclaimer.3")}</li>
        <li>{t("disclaimer.4")}</li>
      </ul>
    </aside>
  );
}
