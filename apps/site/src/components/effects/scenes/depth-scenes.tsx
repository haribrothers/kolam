"use client";

import { BadgeSwing } from "@internal/ui/components/badge-swing";
import { Kolam3D } from "@internal/ui/components/kolam-3d";
import { ModelStage } from "@internal/ui/components/model-stage";
import { ParticleMorph } from "@internal/ui/components/particle-morph";
import { attendee, lampModel } from "../../../lib/depth-code";
import type { GalleryScene, SceneProps } from "./scenes";

/**
 * The 3D effects in small scenes. Each uses the effect's own component. Its buttons are left out of
 * the picture, as a card can't be used by hand.
 */

const filled = "absolute inset-0 [&_button]:hidden";

/** A shop's lamp, turning on its stage. */
function LampScene(_: SceneProps) {
  return (
    <div className={filled}>
      <ModelStage {...lampModel} fit={0.85} rotateSpeed={1} rotateDelay={0} intro="fade" />
    </div>
  );
}

/** A kolam drawn as a brass ribbon. */
function RibbonScene(_: SceneProps) {
  return (
    <div className={filled}>
      <Kolam3D preset="brass-inlay" />
    </div>
  );
}

/** A speaker's pass, dropping in on its strap. */
function PassScene(_: SceneProps) {
  return (
    <div className={filled}>
      <BadgeSwing
        {...attendee}
        event="Pulli Conf 2027"
        photo="/samples/images/portrait.webp"
        strapText="PULLI CONF"
        className="h-full [&>:first-child]:h-full"
      />
    </div>
  );
}

/** A lotus of dots that flows into an oil lamp and back. */
function DotsScene({ playing }: SceneProps) {
  return (
    <div className={filled}>
      <ParticleMorph label="" autoplay={playing ? 1.5 : 0} count={2600} intro="none" />
    </div>
  );
}

export const depthScenes: Readonly<Record<string, GalleryScene>> = {
  "model-stage": { Scene: LampScene, plays: 6000 },
  "kolam-3d": { Scene: RibbonScene, plays: 6000 },
  "badge-swing": { Scene: PassScene, plays: 6000 },
  "particle-morph": { Scene: DotsScene, plays: 7000 },
};
