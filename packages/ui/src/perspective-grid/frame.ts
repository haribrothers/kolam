// Draws any moment of it at any size, for the site's downloads. Never installed.
import { painterByChoice } from "../../system/frame";
import { createFloor } from "./perspective-grid-floor.engine";
import { createRoom } from "./perspective-grid-room.engine";
import { type PerspectiveGridLook, perspectiveGridColors } from "./styles";

const shapes = { floor: createFloor, room: createRoom };

/** A painter that becomes the shape its settings name when it is first given a scene. */
export const createFrame = painterByChoice<PerspectiveGridLook>(
  ({ shape }) => shapes[shape],
  perspectiveGridColors,
);
