// What both shapes of the grid share: lines on a flat face that stay crisp in front and go before
// they crowd together, the light that scans along it, and how light becomes ink on a light ground.
import { type CreatePainter, clamp, shaderProgram, smooth } from "../../lib/background/background";
import { lightFragment, lightPainter } from "../../lib/light-pass/light-pass";
import { tokenColor } from "../../system/color";
import type { PerspectiveGridLook } from "./styles";

/**
 * The start of a shape's shader. uLine: width in px, style, depth fade, shading. uScan: where the
 * light is and how strong, for two lights at most; uTail: its width, its trail, the side its trail
 * is on for each light. uMore: reflection, points, lean, how open. `net(at, cell, px)` is how much
 * of the lines covers a place on a face, in x, and how much of a crossing, in y: `px` is how much
 * of the face one pixel covers each way. `lit` writes a hue's light with white-hot light over it.
 */
const gridKit = `${lightFragment}
uniform vec4 uLine, uScan, uTail, uMore;
uniform float uFocus, uRing;
float lineOf(float far, float cell, float px, float wide) {
  // A line thinner than a pixel is drawn a pixel wide and fainter.
  float half_ = max(wide, 1.0) * 0.5 * px;
  float on = clamp((half_ - far) / px + 0.5, 0.0, 1.0) * min(wide, 1.0);
  // Gone before the lines stand so close that they would run into a grey smear.
  return on * smoothstep(3.0, 10.0, cell / px);
}
float broken(float along, float cell, float px) {
  if (uLine.y < 0.5) return 1.0;
  float n = uLine.y < 1.5 ? 2.0 : 6.0;
  float x = abs(fract(along / cell * n + 0.25 * uLine.y) - 0.5);
  float on = smoothstep(0.02, -0.02, x - (uLine.y < 1.5 ? 0.27 : 0.2));
  return mix(on, 0.45, smoothstep(0.1, 0.35, px * n / cell));
}
vec2 net(vec2 at, vec2 cell, vec2 px, vec2 wide) {
  vec2 far = abs(fract(at / cell + 0.5) - 0.5) * cell;
  float a = lineOf(far.x, cell.x, px.x, wide.x) * broken(at.y, cell.y, px.y);
  float b = lineOf(far.y, cell.y, px.y, wide.y) * broken(at.x, cell.x, px.x);
  vec2 d = far / (px * 2.4);
  return vec2(max(a, b), exp(-dot(d, d)) * smoothstep(6.0, 16.0, min(cell.x / px.x, cell.y / px.y)));
}
// The light at a depth: a thin, bright line, and a glow behind it that is longer on the side it
// has passed.
vec2 scanned(float z) {
  vec2 sum = vec2(0);
  for (int i = 0; i < 2; i++) {
    vec2 s = i == 0 ? uScan.xy : uScan.zw;
    float far = z - s.x;
    float behind = far * (i == 0 ? uTail.z : uTail.w);
    // About as thin on the screen when it is near as when it is far.
    float thin = far / (0.0085 * pow(max(s.x, 1.0), 1.25) * uTail.x);
    sum.x += s.y * exp(-thin * thin);
    float long_ = behind < 0.0 ? (0.1 + 0.75 * uTail.y) : 0.09;
    sum.y += s.y * exp(-abs(far) / (long_ * (0.5 + 0.5 * uTail.x)));
  }
  return sum;
}
float ring(float far, float age) {
  far = (far - age * 1.15) / uRing;
  return age > 0.0 ? exp(-far * far) * exp(-age * 0.75) * smoothstep(0.0, 0.1, age) : 0.0;
}
void lit(vec3 hue, float light, float hot) {
  if (uDark > 0.5) o = vec4(hue * light + hot, 1);
  else {
    float a = 1.0 - exp(-1.5 * light - 2.2 * hot);
    o = vec4(mix(hue, hue * 0.3, clamp(hot, 0.0, 1.0)) * a, a);
  }
}
`;

/** Seconds from one scan's start to the next. */
const every = (look: PerspectiveGridLook) => look.scanTime + look.scanPause;

/** Where a scan is at a moment: how far along, 0 to 1, how strong, and which way it goes. */
const scanAt = (look: PerspectiveGridLook, time: number) => {
  if (!look.scan) return { at: 0, on: 0, way: 1 };
  const turn = Math.floor(time / every(look));
  const share = (time - turn * every(look)) / look.scanTime;
  const back = look.scanTo === "near" || (look.scanTo === "both" && turn % 2 === 1);
  return {
    at: back ? 1 - share : share,
    // It comes in and goes out softly, and waits unseen between two runs.
    on: smooth(share / 0.12) * smooth((1.12 - share) / 0.2),
    way: back ? -1 : 1,
  };
};

/** Draws one shape. `depthOf` is how far its light runs. */
export const gridPainter =
  (
    shader: string,
    depthOf: (look: PerspectiveGridLook) => readonly [near: number, far: number],
    uniforms: (look: PerspectiveGridLook, wide: number) => Record<string, number | number[]>,
    rest: number,
  ): CreatePainter<PerspectiveGridLook> =>
  (canvas) =>
    lightPainter<PerspectiveGridLook>(
      canvas,
      (gl) => {
        const program = shaderProgram(gl, gridKit + shader);
        if (!program) return undefined;
        let focus = 1;
        return {
          colors: (look) => [look.color, look.color2, look.color3].map(tokenColor),
          prepare() {
            // The theme says how strong its perspective is: 1000 px is the usual one.
            const set = Number.parseFloat(
              getComputedStyle(canvas).getPropertyValue("--perspective"),
            );
            focus = set > 0 ? clamp(set / 1000, 0.4, 2.5) : 1;
          },
          paint({ scene, now, use, cover, sheet }) {
            const { settings: look, width, height, ratio, still } = scene;
            const [near, far] = depthOf(look);
            const place = (share: number) => near + (far - near) * share;
            const scan = scanAt(look, now.time);
            // A click can send a light of its own down the grid.
            const last = look.clickStyle === "scan" ? now.waves.at(-1) : undefined;
            const run = last ? last.age / 2.2 : 0;
            use(program, {
              uLine: [
                look.lineWidth * ratio,
                ["solid", "dashed", "dots"].indexOf(look.lineStyle),
                look.depthFade,
                look.shading,
              ],
              uScan: [
                place(scan.at),
                scan.on,
                place(run),
                last ? smooth(run / 0.1) * smooth((1.1 - run) / 0.25) : 0,
              ],
              uTail: [look.scanWidth, look.scanTrail, scan.way, 1],
              uMore: [
                look.reflection,
                look.points ? 1 : 0,
                look.lean,
                still || !look.entrance ? 1 : smooth(now.age / 1.8),
              ],
              uFocus: focus,
              uRing: 0.06 * look.scanWidth + 0.02,
              uWaves:
                look.clickStyle === "ring"
                  ? [0, 1, 2].flatMap((i) => {
                      const one = now.waves[i];
                      return one ? [one.x, one.y, Math.max(one.age, 1e-3)] : [0, 0, 0];
                    })
                  : Array(9).fill(0),
              ...uniforms(look, width / height),
            });
            cover(sheet);
          },
          release: program.release,
        };
      },
      { wave: 4, floor: 0.45, rest },
    );
