"use client";

import { useRef } from "react";
import { clamp, useBackground } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { ikatBandsPresets } from "./presets";
import { type IkatBandsLook, type IkatBandsProps, ikatBandsStyles } from "./styles";

/**
 * Bands of ikat behind its content. Their diamonds and arrows have the feathered edges of threads
 * dyed before weaving, and the bands shift slowly sideways. Behind content marked `data-quiet` they
 * are softened, so text there stays readable. They stop off screen and in a hidden tab; with reduced
 * motion the cloth holds still.
 */
export function IkatBands(props: IkatBandsProps) {
  const {
    direction = "horizontal",
    size = 130,
    feather = 0.5,
    color = "accent",
    color2 = "chart-4",
    color3 = "chart-3",
    strength = 0.8,
    speed = 1,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, ikatBandsPresets);
  const own = useRef<HTMLDivElement | null>(null);

  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = ikatBandsStyles();
  const look: IkatBandsLook = {
    direction,
    size: clamp(size, 50, 260),
    feather: clamp(feather, 0, 1),
    color,
    color2,
    color3,
    strength: clamp(strength, 0, 1),
    speed: clamp(speed, 0, 3),
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas } = useBackground(
    own,
    () => import("./ikat-bands.engine").then((engine) => engine.createIkatBands),
    { settings: look, quiet, running: onScreen, still },
  );

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="ikat-bands"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      <div aria-hidden="true" className={styles.layer()}>
        <canvas ref={canvas} className={styles.canvas()} />
      </div>
      {children}
    </div>
  );
}
