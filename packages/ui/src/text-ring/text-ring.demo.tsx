import { Icon } from "../icon";
import { TextRing } from ".";

export function TextRingDemo() {
  return (
    <TextRing
      text="Made with Kolam · Made with care · "
      className="font-medium text-foreground text-lg"
    >
      <Icon name="check" className="size-8 text-accent-text" />
    </TextRing>
  );
}
