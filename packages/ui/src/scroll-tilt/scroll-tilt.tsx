"use client";

import { playOnScroll } from "@kolamui/motion/scroll";
import { useEffect, useRef } from "react";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { scrollTiltPresets } from "./presets";
import { type ScrollTiltProps, scrollTiltStyles } from "./styles";

/**
 * A panel that lies back as it scrolls into view and stands upright by the time it reaches the
 * middle of it, seen from close by, at `--perspective-near`. Only `transform` and `opacity` change. With reduced
 * motion it is upright all the time.
 */
export function ScrollTilt(props: ScrollTiltProps) {
  const {
    children,
    angle = 20,
    turn = 0,
    leave = false,
    scale = 1,
    fade = 0,
    radius = 16,
    className,
    ref,
    ...rest
  } = withPreset<ScrollTiltProps>(props, scrollTiltPresets);
  const root = useRef<HTMLDivElement | null>(null);
  const panel = useRef<HTMLDivElement | null>(null);
  const still = useStill(root);

  useEffect(() => {
    const [track, node] = [root.current, panel.current];
    if (!track || !node || still) return;
    const least = Math.min(1, Math.max(0, 1 - fade));
    // 1 as it comes in, 0 upright and -1 as it goes out at the top.
    // Seen from close by, the edge that leans toward the viewer would grow wider than the panel's
    // place, so the panel goes back until that edge is as far off as the page.
    const back = (height: number, lean: number) =>
      Math.sin((Math.abs(angle * lean) * Math.PI) / 180) * (height / 2) +
      Math.sin((Math.abs(turn * lean) * Math.PI) / 180) * (node.offsetWidth / 2);
    const look = (height: number, lean: number): Keyframe => ({
      transform: `perspective(var(--tilt-far)) translateZ(${-back(height, lean).toFixed(1)}px) rotateX(${angle * lean}deg) rotateY(calc(${turn * lean}deg * var(--tilt-side))) scale(${1 - (1 - scale) * Math.abs(lean)})`,
      opacity: 1 - (1 - least) * Math.abs(lean),
    });
    return playOnScroll(track, ({ view, track: height, at }) => {
      const middle = at(height / 2, view / 2);
      return [
        [
          node,
          [
            { offset: 0, ...look(height, 1) },
            // Only once enough of it shows to be seen standing up.
            { offset: middle * 0.35, ...look(height, 1) },
            { offset: middle, ...look(height, 0) },
            { offset: 1, ...look(height, leave ? -1 : 0) },
          ],
        ],
      ];
    });
  }, [still, angle, turn, leave, scale, fade]);

  const styles = scrollTiltStyles();
  return (
    <div
      {...rest}
      ref={shareRef(root, ref)}
      data-slot="scroll-tilt"
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
    >
      <div ref={panel} className={styles.panel()} style={{ borderRadius: radius }}>
        {children}
      </div>
    </div>
  );
}
