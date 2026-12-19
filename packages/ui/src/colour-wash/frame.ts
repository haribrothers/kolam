// Draws any moment of the wash at any size, for the site's downloads. Never installed.
import { painterByChoice } from "../../system/frame";
import { createBlinds } from "./colour-wash-blinds.engine";
import { createFlow } from "./colour-wash-flow.engine";
import { createPools } from "./colour-wash-pools.engine";
import { type ColourWashLook, colourWashColors } from "./styles";

const styles = { flow: createFlow, pools: createPools, blinds: createBlinds };

/** A painter that becomes the style its settings name when it is first given a scene. */
export const createFrame = painterByChoice<ColourWashLook>(
  ({ style }) => styles[style],
  colourWashColors,
);
