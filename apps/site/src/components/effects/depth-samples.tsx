"use client";

import { BadgeSwing } from "@internal/ui/components/badge-swing";
import { Kolam3D } from "@internal/ui/components/kolam-3d";
import { ModelStage } from "@internal/ui/components/model-stage";
import { ParticleMorph } from "@internal/ui/components/particle-morph";
import type { ReactNode } from "react";
import { attendee, lampModel, particleLabel } from "@/lib/depth-code";
import type { ControlValues } from "@/lib/live-playground/controls";

/** The 3D effects as their playgrounds show them. */

export const depthSamples: Readonly<Record<string, (values: ControlValues) => ReactNode>> = {
  "model-stage": (values) => <ModelStage {...values} {...lampModel} className="max-w-2xl" />,
  "kolam-3d": (values) => <Kolam3D {...values} className="max-w-2xl" />,
  // A field left empty is a prop left out: with no photo the badge shows a kolam.
  "badge-swing": ({ event, photo, ...values }) => (
    <BadgeSwing
      {...values}
      {...attendee}
      {...(event ? { event: String(event) } : {})}
      {...(photo ? { photo: String(photo) } : {})}
    />
  ),
  // A word names itself.
  "particle-morph": (values) => (
    <ParticleMorph
      {...values}
      {...(values.source === "text" ? {} : { label: particleLabel })}
      className="max-w-2xl"
    />
  ),
};
