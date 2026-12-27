// Draws any moment of it at any size, for the site's downloads. Never installed.
import { painterByChoice } from "../../system/frame";
import { createFloat } from "./ripple-lines-float.engine";
import { createSwell } from "./ripple-lines-swell.engine";
import { type RippleLinesLook, rippleLinesColors } from "./styles";

const modes = { swell: createSwell, float: createFloat };

/** A painter that becomes the mode its settings name when it is first given a scene. */
export const createFrame = painterByChoice<RippleLinesLook>(
  ({ mode }) => modes[mode],
  rippleLinesColors,
);
