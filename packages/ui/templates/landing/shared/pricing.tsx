import { Pricing02 } from "../../../blocks/pricing-02/pricing-02";
import { pricing } from "./content";
import { sectionAnchor, sectionSpace } from "./page-section";

/** The plans, with a switch between monthly and yearly prices. */
export function Pricing() {
  return (
    <div id="pricing" className={sectionAnchor}>
      <Pricing02 {...pricing} className={sectionSpace} />
    </div>
  );
}
