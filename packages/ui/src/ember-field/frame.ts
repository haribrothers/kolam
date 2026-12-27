// Draws any moment of it at any size, for the site's downloads. Never installed.
import { painterByChoice } from "../../system/frame";
import { createCurrents } from "./ember-field-currents.engine";
import { createScreen } from "./ember-field-screen.engine";
import { createSwirl } from "./ember-field-swirl.engine";
import { createWave } from "./ember-field-wave.engine";
import { type EmberFieldLook, emberFieldColors } from "./styles";

const styles = {
  wave: createWave,
  swirl: createSwirl,
  screen: createScreen,
  currents: createCurrents,
};

/** A painter that becomes the style its settings name when it is first given a scene. */
export const createFrame = painterByChoice<EmberFieldLook>(
  ({ style }) => styles[style],
  emberFieldColors,
);
