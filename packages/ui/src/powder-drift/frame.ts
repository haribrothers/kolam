// Draws any moment of the specks at any size, for the site's downloads. Never installed.
import type { CreatePainter } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { painterByChoice } from "../../system/frame";
import { createBeads } from "./powder-drift-beads.engine";
import { createBowl } from "./powder-drift-bowl.engine";
import { createBox } from "./powder-drift-box.engine";
import { createDashes } from "./powder-drift-dashes.engine";
import { createFlakes } from "./powder-drift-flakes.engine";
import { createFly } from "./powder-drift-fly.engine";
import { createPetals } from "./powder-drift-petals.engine";
import { createPowder } from "./powder-drift-powder.engine";
import { createStars } from "./powder-drift-stars.engine";
import {
  type PowderDriftKind,
  type PowderDriftLook,
  powderDriftColors,
  powderDriftKind,
} from "./styles";

const kinds: Record<PowderDriftKind, CreatePainter<PowderDriftLook>> = {
  powder: createPowder,
  petals: createPetals,
  stars: createStars,
  beads: createBeads,
  bowl: createBowl,
  box: createBox,
  fly: createFly,
  flakes: createFlakes,
  dashes: createDashes,
};

/** A painter that becomes the drawing its settings ask for when it is first given a scene. */
export const createFrame = painterByChoice<PowderDriftLook>(
  (look) => kinds[powderDriftKind(look)],
  // The box of balls lights them with a colour of its own.
  (look) => [
    ...powderDriftColors(look),
    ...(powderDriftKind(look) === "box" ? [tokenColor(look.lightColor)] : []),
  ],
);
