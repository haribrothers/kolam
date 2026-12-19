// Draws any moment of it at any size, for the site's downloads. Never installed.
import { painterByChoice } from "../../system/frame";
import { createBurst } from "./spectrum-burst.engine";
import { createMosaic } from "./spectrum-mosaic.engine";
import { createPyramid } from "./spectrum-pyramid.engine";
import { createRefract } from "./spectrum-refract.engine";
import { createShards } from "./spectrum-shards.engine";
import { type SpectrumLook, spectrumColors } from "./styles";

const styles = {
  pyramid: createPyramid,
  burst: createBurst,
  mosaic: createMosaic,
  shards: createShards,
  refract: createRefract,
};

/** A painter that becomes the style its settings name when it is first given a scene. */
export const createFrame = painterByChoice<SpectrumLook>(
  ({ style }) => styles[style],
  spectrumColors,
);
