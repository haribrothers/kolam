import { Features02 } from "../../../blocks/features-02/features-02";
import { features } from "./content";
import { sectionAnchor, sectionSpace } from "./page-section";

/** Six reasons to pick the product. */
export function Features() {
  return (
    <div id="features" className={sectionAnchor}>
      <Features02
        eyebrow={features.eyebrow}
        title={features.title}
        features={features.items}
        className={sectionSpace}
      />
    </div>
  );
}
