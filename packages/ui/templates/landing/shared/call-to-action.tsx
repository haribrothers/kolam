import { Cta01 } from "../../../blocks/cta-01/cta-01";
import { callToAction } from "./content";
import { sectionSpace } from "./page-section";

/** One last step before the footer. */
export function CallToAction() {
  return <Cta01 {...callToAction} className={sectionSpace} />;
}
