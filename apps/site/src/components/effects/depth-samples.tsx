"use client";

import { BadgeSwing } from "@internal/ui/components/badge-swing";
import { Kolam3D } from "@internal/ui/components/kolam-3d";
import { ModelStage } from "@internal/ui/components/model-stage";
import { ParticleMorph } from "@internal/ui/components/particle-morph";
import type { ReactNode } from "react";
import { attendee, lampModel, particleLabel } from "@/lib/depth-code";
import type { ControlValues } from "@/lib/live-playground/controls";

/** The 3D effects as their playgrounds show them: on the whole stage, in its middle. */
const Middle = ({ children }: { children: ReactNode }) => (
  <div className="flex h-full min-h-120 flex-col items-center justify-center px-2 pb-14">
    {children}
  </div>
);

/** As tall as it is wide, for a stage that is taller than most pages give it. */
const square = "max-w-xl [&_[role=img]]:aspect-square";

export const depthSamples: Readonly<Record<string, (values: ControlValues) => ReactNode>> = {
  "model-stage": (values) => (
    <Middle>
      <ModelStage
        {...values}
        {...lampModel}
        // The poster was taken on a wider stage; covering this one it is as tall as the model.
        className={`${square} [&_img]:object-cover`}
      />
    </Middle>
  ),
  "kolam-3d": (values) => (
    <Middle>
      <Kolam3D {...values} className={square} />
    </Middle>
  ),
  // A field left empty is a prop left out: with no photo the badge shows a kolam.
  "badge-swing": ({ event, photo, ...values }) => (
    // Its strap hangs from the top edge.
    <div className="h-full min-h-100 pb-10">
      <BadgeSwing
        {...values}
        {...attendee}
        {...(event ? { event: String(event) } : {})}
        {...(photo ? { photo: String(photo) } : {})}
        className="h-full [&>:first-child]:min-h-0 [&>:first-child]:flex-1"
      />
    </div>
  ),
  // A word names itself.
  "particle-morph": (values) => (
    <Middle>
      <ParticleMorph
        {...values}
        {...(values.source === "text" ? {} : { label: particleLabel })}
        className={square}
      />
    </Middle>
  ),
};
