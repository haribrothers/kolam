// Draws any moment of it at any size, for the site's downloads. Never installed.
import { painterByChoice } from "../../system/frame";
import { createLines } from "./scan-sweep-lines.engine";
import { createRound } from "./scan-sweep-round.engine";
import { type ScanSweepLook, scanSweepColors } from "./styles";

const styles = { round: createRound, lines: createLines };

/** A painter that becomes the style its settings name when it is first given a scene. */
export const createFrame = painterByChoice<ScanSweepLook>(
  ({ style }) => styles[style],
  scanSweepColors,
);
