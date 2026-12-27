"use client";

import { ModelStage } from ".";

export function ModelStageDemo() {
  return (
    <ModelStage
      src="/samples/models/brass-lamp.glb"
      alt="Brass oil lamp with four wicks"
      poster="/samples/models/brass-lamp.webp"
      className="max-w-2xl"
    />
  );
}
