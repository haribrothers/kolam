import { TextAlongPath } from ".";

export function TextAlongPathDemo() {
  return (
    <TextAlongPath
      text="One line around every dot · "
      loop
      repeat
      band
      draggable
      className="max-w-xs font-medium text-foreground"
    />
  );
}
