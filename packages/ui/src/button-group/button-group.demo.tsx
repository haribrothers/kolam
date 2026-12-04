import { AlignCenterIcon, AlignLeftIcon, ChevronDownIcon, ListIcon } from "../../demo/icons";
import { Button } from "../button";
import { ButtonGroup } from ".";

export function ButtonGroupDemo() {
  return (
    <div className="flex flex-wrap items-start gap-6">
      <ButtonGroup attached aria-label="Message actions">
        <Button variant="outline">Archive</Button>
        <Button variant="outline">Snooze</Button>
        <Button variant="outline">Delete</Button>
      </ButtonGroup>
      <ButtonGroup attached aria-label="Publish">
        <Button>Publish</Button>
        <Button size="icon" aria-label="More publish options">
          <ChevronDownIcon />
        </Button>
      </ButtonGroup>
      <ButtonGroup attached aria-label="Text alignment">
        <Button variant="outline" size="icon" aria-label="Align left">
          <AlignLeftIcon />
        </Button>
        <Button variant="outline" size="icon" aria-label="Align centre">
          <AlignCenterIcon />
        </Button>
        <Button variant="outline" size="icon" aria-label="List">
          <ListIcon />
        </Button>
      </ButtonGroup>
      <ButtonGroup attached orientation="vertical" aria-label="Zoom">
        <Button variant="outline">Zoom in</Button>
        <Button variant="outline">Zoom out</Button>
      </ButtonGroup>
    </div>
  );
}
