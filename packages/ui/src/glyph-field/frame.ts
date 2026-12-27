// Draws any moment of it at any size, for the site's downloads. Never installed.
import { painterByChoice } from "../../system/frame";
import { createCalm } from "./glyph-field-calm.engine";
import { createGradient } from "./glyph-field-gradient.engine";
import { createLetters } from "./glyph-field-letters.engine";
import { createNeon } from "./glyph-field-neon.engine";
import { createTerminal } from "./glyph-field-terminal.engine";
import { type GlyphFieldLook, glyphFieldColors } from "./styles";

const styles = {
  terminal: createTerminal,
  gradient: createGradient,
  neon: createNeon,
  letters: createLetters,
  calm: createCalm,
};

/** A painter that becomes the style its settings name when it is first given a scene. */
export const createFrame = painterByChoice<GlyphFieldLook>(
  ({ style }) => styles[style],
  glyphFieldColors,
);
