import { MotionConfig } from "@kolamui/motion";
import { TextRing } from ".";

/** The Text ring standing still: with a mark in the middle, larger and empty, and in Tamil. */
export function TextRingStates() {
  return (
    <MotionConfig reducedMotion="always">
      <div className="flex max-w-4xl flex-wrap items-center gap-10">
        <TextRing
          text="Made with Kolam · Made with care · "
          className="font-medium text-foreground"
        >
          <span className="font-semibold text-2xl text-accent-text">K</span>
        </TextRing>
        <TextRing
          text="Open all day · Every day · "
          className="font-semibold text-2xl text-foreground"
        />
        <TextRing lang="ta" text="கோலம் போடுவோம் · வாருங்கள் · " className="text-foreground text-lg" />
      </div>
    </MotionConfig>
  );
}
