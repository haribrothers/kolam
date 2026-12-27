import { ModelStage } from ".";

const lamp = { src: "/samples/models/brass-lamp.glb", alt: "Brass oil lamp" };

/** The poster, which is what shows whenever nothing may move, and a stage that has none. */
export function ModelStageStates() {
  return (
    <div data-reduced-motion="always" className="grid max-w-4xl grid-cols-2 gap-6">
      <section className="flex min-w-0 flex-col gap-2">
        <p className="caption text-muted-foreground">poster</p>
        <ModelStage {...lamp} poster="/samples/models/brass-lamp.webp" />
      </section>
      <section className="flex min-w-0 flex-col gap-2">
        <p className="caption text-muted-foreground">poster, narrow</p>
        <ModelStage {...lamp} poster="/samples/models/brass-lamp.webp" className="max-w-60" />
      </section>
    </div>
  );
}
