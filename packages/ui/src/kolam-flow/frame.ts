// Draws any moment of it at any size, for the site's downloads. Never installed.
import { painterByChoice } from "../../system/frame";
import { createFibres } from "./kolam-flow-fibres.engine";
import { createFlux } from "./kolam-flow-flux.engine";
import { createLines } from "./kolam-flow-lines.engine";
import { createPinched } from "./kolam-flow-pinched.engine";
import { createTwists } from "./kolam-flow-twists.engine";
import { type KolamFlowLook, kolamFlowColors } from "./styles";

const styles = {
  lines: createLines,
  pinched: createPinched,
  fibres: createFibres,
  flux: createFlux,
  twists: createTwists,
};

/** A painter that becomes the style its settings name when it is first given a scene. */
export const createFrame = painterByChoice<KolamFlowLook>(
  ({ style }) => styles[style],
  kolamFlowColors,
);
