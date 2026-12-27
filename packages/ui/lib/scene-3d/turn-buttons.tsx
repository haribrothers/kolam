import type { ReactNode } from "react";
import { Button } from "../../src/button";
import { Icon } from "../../src/icon";

/** The two buttons that turn a scene, for whoever doesn't drag. `children` go between them. */
export function TurnButtons({
  onTurn,
  left = "Turn left",
  right = "Turn right",
  children,
}: {
  /** Called with -1 for left and 1 for right. */
  onTurn: (way: -1 | 1) => void;
  /** What the buttons are called. */
  left?: string;
  right?: string;
  children?: ReactNode;
}) {
  return (
    // Left and right are sides of the scene, which stay put in right-to-left text.
    <div dir="ltr" className="flex items-center justify-center gap-3">
      <Button variant="outline" size="icon" aria-label={left} onClick={() => onTurn(-1)}>
        <Icon name="chevron-left" />
      </Button>
      {children}
      <Button variant="outline" size="icon" aria-label={right} onClick={() => onTurn(1)}>
        <Icon name="chevron-right" />
      </Button>
    </div>
  );
}
