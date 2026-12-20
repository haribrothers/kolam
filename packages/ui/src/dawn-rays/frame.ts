// Draws any moment of the light at any size, for the site's downloads. Never installed.
import { tokenColor } from "../../system/color";
import { painterByChoice } from "../../system/frame";
import { createDawnRays } from "./dawn-rays.engine";
import { createPillar } from "./dawn-rays-pillar.engine";
import { type DawnRaysLook, dawnRaysKind } from "./styles";

/** A painter that becomes the rays or the pillar when it is first given a scene. */
export const createFrame = painterByChoice<DawnRaysLook>(
  (look) => (dawnRaysKind(look) === "pillar" ? createPillar : createDawnRays),
  (look) =>
    dawnRaysKind(look) === "pillar"
      ? [look.color, look.colors > 1 ? look.color2 : look.color].map(tokenColor)
      : [
          ...[look.color, look.color2, look.color3].slice(0, Math.min(3, Math.max(1, look.colors))),
          ...(look.dust ? [look.dustColor] : []),
        ].map(tokenColor),
);
