// Draws any moment of it at any size, for the site's downloads. Never installed.
import { painterByChoice } from "../../system/frame";
import { createLight } from "./interactive-grid-light.engine";
import { createRipple } from "./interactive-grid-ripple.engine";
import { createSpring } from "./interactive-grid-spring.engine";
import { createTurn } from "./interactive-grid-turn.engine";
import { type InteractiveGridLook, interactiveGridColors } from "./styles";

const effects = {
  light: createLight,
  ripple: createRipple,
  turn: createTurn,
  spring: createSpring,
};

/** A painter that becomes the effect its settings name when it is first given a scene. */
export const createFrame = painterByChoice<InteractiveGridLook>(
  ({ effect }) => effects[effect],
  interactiveGridColors,
);
