// Draws any moment of it at any size, for the site's downloads. Never installed.
import { painterByChoice } from "../../system/frame";
import { createLandscape } from "./contour-lines-landscape.engine";
import { createMap } from "./contour-lines-map.engine";
import { type ContourLinesLook, contourLinesColors } from "./styles";

const views = { landscape: createLandscape, map: createMap };

/** A painter that becomes the view its settings name when it is first given a scene. */
export const createFrame = painterByChoice<ContourLinesLook>(
  ({ view }) => views[view],
  contourLinesColors,
);
