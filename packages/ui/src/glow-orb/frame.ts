// Draws any moment of it at any size, for the site's downloads. Never installed.
import type { BackgroundScene, CreatePainter } from "../../lib/background/background";
import { painterByChoice } from "../../system/frame";
import { createFilaments } from "./glow-orb-filaments.engine";
import { createGlass } from "./glow-orb-glass.engine";
import { createHalo } from "./glow-orb-halo.engine";
import { createRings } from "./glow-orb-rings.engine";
import { createSoft } from "./glow-orb-soft.engine";
import { type GlowOrbLook, glowOrbColors } from "./styles";

const styles = {
  soft: createSoft,
  halo: createHalo,
  glass: createGlass,
  filaments: createFilaments,
  rings: createRings,
};

/** The playground's level of 0 is none, as its slider has no other way to leave it out. */
const heard = (scene: BackgroundScene<GlowOrbLook>): BackgroundScene<GlowOrbLook> => ({
  ...scene,
  settings: { ...scene.settings, level: scene.settings.level || -1 },
});

/** A painter that becomes the style its settings name when it is first given a scene. */
export const createFrame: CreatePainter<GlowOrbLook> = (canvas) => {
  const painter = painterByChoice<GlowOrbLook>(({ style }) => styles[style], glowOrbColors)(canvas);
  return (
    painter && {
      ...painter,
      prepare: (scene) => painter.prepare?.(heard(scene)),
      advance: (seconds, scene) => painter.advance(seconds, heard(scene)),
      draw: (scene) => painter.draw(heard(scene)),
      restore: (moment, scene) => painter.restore(moment, heard(scene)),
    }
  );
};
