import { Avatar } from "../avatar";
import { Marker, type MarkerProps } from ".";

export function MarkerDemo(preview: Partial<MarkerProps>) {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Marker variant="separator" label="Today" />
      <Marker
        variant="note"
        icon={<Avatar size="xs" name="Asha Kumar" />}
        label={
          <>
            <b>Asha Kumar</b> joined the chat · 10:31
          </>
        }
      />
      <Marker variant="status" state="done" label="Searched 12 pages in 2.4 s" />
      <Marker variant="status" state="running" label="Searching the docs…" {...preview} />
    </div>
  );
}
