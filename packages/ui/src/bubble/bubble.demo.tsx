import { Avatar } from "../avatar";
import { Bubble, type BubbleProps } from ".";

export function BubbleDemo(preview: Partial<BubbleProps>) {
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <Bubble {...preview}>Can you send the slides before the call?</Bubble>
      <Bubble variant="primary" align="end">
        Sent. They're in the shared folder.
      </Bubble>
      {/* A run from one sender: one name and avatar, bubbles 2 px apart. */}
      <div className="flex items-end gap-2" data-testid="bubble-run">
        <Avatar size="sm" name="Asha Kumar" />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="mb-1 text-muted-foreground text-xs">Asha Kumar</span>
          <Bubble group="first">Morning</Bubble>
          <Bubble group="middle">The build passed overnight</Bubble>
          <Bubble group="last">Shall I ship it?</Bubble>
        </div>
      </div>
    </div>
  );
}
