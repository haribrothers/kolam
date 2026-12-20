// Draws any moment of it at any size, for the site's downloads. Never installed.
import { painterByChoice } from "../../system/frame";
import { createCorridor } from "./light-corridor-corridor.engine";
import { createFall } from "./light-corridor-fall.engine";
import { createRoad } from "./light-corridor-road.engine";
import { createSpiral } from "./light-corridor-spiral.engine";
import { type LightCorridorLook, lightCorridorColors } from "./styles";

const styles = {
  corridor: createCorridor,
  spiral: createSpiral,
  fall: createFall,
  road: createRoad,
};

/** A painter that becomes the style its settings name when it is first given a scene. */
export const createFrame = painterByChoice<LightCorridorLook>(
  ({ style }) => styles[style],
  lightCorridorColors,
);
