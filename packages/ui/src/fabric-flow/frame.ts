// Draws any moment of it at any size, for the site's downloads. Never installed.
import { painterByChoice } from "../../system/frame";
import { createBends } from "./fabric-flow-bends.engine";
import { createDrape } from "./fabric-flow-drape.engine";
import { createIridescent } from "./fabric-flow-iridescent.engine";
import { createSatin } from "./fabric-flow-satin.engine";
import { createSheen } from "./fabric-flow-sheen.engine";
import { createSliced } from "./fabric-flow-sliced.engine";
import { createVeil } from "./fabric-flow-veil.engine";
import { type FabricFlowLook, fabricFlowColors } from "./styles";

const styles = {
  sheen: createSheen,
  satin: createSatin,
  sliced: createSliced,
  veil: createVeil,
  bends: createBends,
  iridescent: createIridescent,
  drape: createDrape,
};

/** A painter that becomes the style its settings name when it is first given a scene. */
export const createFrame = painterByChoice<FabricFlowLook>(
  ({ style }) => styles[style],
  fabricFlowColors,
);
