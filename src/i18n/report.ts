import type { ReactNode } from "react";

/**
 * Tier-2 copy: the narrative prose. Each field is a `ReactNode` so inline
 * markup (<strong>, term spans, formula blocks) is authored per language
 * rather than smuggled through a string table.
 *
 * `report.en.tsx` and `report.th.tsx` are both typed `: ReportCopy`, so adding
 * a field here fails the build until every language supplies it.
 */
export interface ReportCopy {
  heroEyebrow: ReactNode;
  heroTitle: ReactNode;
  heroLede: ReactNode;

  s01Title: ReactNode;
  s01Body: ReactNode;
  s01CalloutLabel: ReactNode;
  s01CalloutBody: ReactNode;

  s02Title: ReactNode;
  s02Body: ReactNode;

  s03Title: ReactNode;
  s03Body: ReactNode;
  s03CalloutLabel: ReactNode;
  s03CalloutBody: ReactNode;

  s04Title: ReactNode;
  s04Body: ReactNode;

  s05Title: ReactNode;
  s05Body: ReactNode;

  s06Title: ReactNode;
  s06Body: ReactNode;

  s07Title: ReactNode;
  s07Body: ReactNode;

  /** Completion-point readout: delivery slipped past the target COD. */
  transferLate: (months: number, penalty: string, forgoneRent: string) => ReactNode;
  /** Completion-point readout: delivery beat the target COD. */
  transferEarly: (months: number, bonus: string) => ReactNode;
  /** Completion-point readout: delivered exactly on the target COD. */
  transferOnTime: ReactNode;
}
