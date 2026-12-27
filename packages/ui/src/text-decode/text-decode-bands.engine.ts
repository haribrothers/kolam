// Signal and static: the text drawn in several copies, each showing a band or some strips of it.
// Loaded only for those two effects.

import type { TextDecodeEngine, TextDecodeLook } from "./styles";
import { clamp, createTextDecode, type Part, share01 } from "./text-decode.engine";

/**
 * The band a signal run moves aside, in % of the text's height, and how far it is from its place
 * (-1 to 1). A band is put somewhere new only while it is at rest, so nothing jumps.
 */
function bandOf(mode: TextDecodeLook["signalMode"], share: number, seed: number) {
  if (mode === "sweep") {
    const height = 26;
    const top = share * (100 + height) - height;
    if (top > 99 || top + height < 1) return undefined;
    return {
      top: clamp(top, 0, 100),
      bottom: clamp(top + height, 0, 100),
      shift: Math.sin(share * Math.PI) * (1 - share * 0.5),
    };
  }
  // Two pulses, each out and back; the second smaller.
  const pulse = share < 0.5 ? 0 : 1;
  const rand = (key: number) => share01(Math.floor(seed) + pulse, key);
  const height = 14 + rand(1) * 16;
  const top = rand(2) * (100 - height);
  const side = rand(3) > 0.5 ? 1 : -1;
  const shift = side * Math.sin((share * 2 - pulse) * Math.PI) * (pulse ? 0.6 : 1);
  return { top, bottom: top + height, shift };
}

/** Smooth noise between -1 and 1: a few points a second, eased between. */
function noise(seed: number, seconds: number, rate = 6) {
  const at = seconds * rate;
  const from = Math.floor(at);
  const ease = (1 - Math.cos((at - from) * Math.PI)) / 2;
  return (share01(seed, from) * (1 - ease) + share01(seed, from + 1) * ease) * 2 - 1;
}

/** The mask that shows one copy's share of the strips. */
function stripMask(direction: TextDecodeLook["stripDirection"], size: number, strip: number) {
  const stripe = (to: string, at: number, count: number) =>
    `repeating-linear-gradient(${to},transparent 0 ${at * size}px,currentColor ${at * size}px ${(at + 1) * size}px,transparent ${(at + 1) * size}px ${count * size}px)`;
  if (direction === "horizontal") return stripe("to bottom", strip, 3);
  if (direction === "vertical") return stripe("to right", strip, 3);
  return `${stripe("to bottom", strip % 2, 2)},${stripe("to right", Math.floor(strip / 2), 2)}`;
}

/** A tile of soft grain as a mask: mostly solid, nowhere so thin that a letter breaks up. */
let grain: string | undefined;
const grainSize = 96;
function grainMask(): string {
  if (grain !== undefined) return grain;
  const tile = document.createElement("canvas");
  tile.width = tile.height = grainSize;
  const pen = typeof CanvasRenderingContext2D === "undefined" ? null : tile.getContext("2d");
  if (!pen) return "";
  const pixels = pen.createImageData(grainSize, grainSize);
  for (let at = 0; at < grainSize * grainSize; at += 1)
    pixels.data[at * 4 + 3] = 255 * (0.62 + 0.38 * Math.min(1, share01(at, 3) * 1.6));
  pen.putImageData(pixels, 0, 0);
  grain = `url(${tile.toDataURL()})`;
  return grain;
}

/** Places the copies on each frame. They are gone once a run has settled, but for the grain. */
function placer(): NonNullable<Part["place"]> {
  // How much of the static the pointer is calling up and where, and how much grain shows. Both
  // ease in and out, so nothing snaps.
  let near = 0;
  let grainy = 0;
  let at = { x: 0, y: 0 };
  return (layers, { look, clock, step, runStart, runEnd, still, held, spot }) => {
    const grains = look.effect === "static" && look.loop && !still && !held;
    const follow = still ? 1 : Math.min(1, step / 140);
    if (spot) at = spot;
    near += ((grains && spot ? 1 : 0) - near) * follow;
    grainy += ((grains && clock >= runEnd ? 1 : 0) - grainy) * follow;
    const span = runEnd - runStart;
    const share = span > 0 ? clamp((clock - runStart) / span) : 1;
    const live = !still && clock < runEnd;
    // Holds most of its strength early on, then settles quickly and cleanly.
    const fading = live ? 1 - share * share : 0;
    const band =
      live && look.effect === "signal" ? bandOf(look.signalMode, share, runStart) : undefined;
    const strips = look.effect === "static";
    // Static under the pointer shows in a soft round patch, and the text around it stays still.
    const patch = strips && !live && near > 0.01;
    const text = layers[0]?.node;
    const size = patch && text ? Number.parseFloat(getComputedStyle(text).fontSize) * 1.9 : 0;
    const round = (inside: boolean) => {
      const [from, to] = inside ? ["currentColor", "transparent"] : ["transparent", "currentColor"];
      return `radial-gradient(circle at ${at.x.toFixed(1)}px ${at.y.toFixed(1)}px,${from} ${(size * 0.55).toFixed(1)}px,${to} ${size.toFixed(1)}px)`;
    };
    for (const { node, role, strip } of layers) {
      const { style } = node;
      if (role === "base") {
        style.maskImage = band
          ? `linear-gradient(currentColor 0 ${band.top}%,transparent ${band.top}% ${band.bottom}%,currentColor ${band.bottom}% 100%)`
          : patch
            ? round(false)
            : "";
        style.opacity = live && strips ? "0" : "";
        continue;
      }
      const shows = role === "strip" ? live || patch : live && (role !== "band" || band);
      style.visibility = shows ? "visible" : "";
      if (!shows) continue;
      if (role === "band" && band) {
        style.clipPath = `inset(${band.top}% -10% ${100 - band.bottom}% -10%)`;
        style.transform = `translateX(${(band.shift * look.signalStrength).toFixed(2)}px)`;
      } else if (role === "strip") {
        const seconds = clock / 1000;
        const reach = look.stripRange * (live ? fading : near * look.hoverIntensity * 0.7);
        const { stripDirection } = look;
        const x = stripDirection === "vertical" ? 0 : noise(strip * 2 + 1, seconds) * reach;
        const y = stripDirection === "horizontal" ? 0 : noise(strip * 2 + 2, seconds) * reach * 0.5;
        style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`;
        const cut = stripMask(stripDirection, look.stripSize, strip);
        style.maskImage = patch ? `${cut},${round(true)}` : cut;
        style.maskComposite = "intersect";
      } else {
        const side = role === "echo1" ? -1 : 1;
        // Out within the first tenth, so the copies part from the letters instead of appearing.
        const out = fading * clamp(share * 10);
        style.color = look[role as "echo1" | "echo2"];
        style.opacity = (0.8 * out).toFixed(3);
        style.transform = `translateX(${(side * look.split * out).toFixed(2)}px)`;
      }
    }
    // The grain covers every copy, and drifts slowly: it never blinks.
    const all = text?.parentElement;
    if (!all) return false;
    const mask = grainy > 0.01 ? grainMask() : "";
    all.style.maskImage = mask
      ? `linear-gradient(color-mix(in srgb,currentColor ${((1 - grainy) * 100).toFixed(1)}%,transparent) 0 100%),${mask}`
      : "";
    if (mask) {
      const drift = (clock / 1000) * 5;
      all.style.maskPosition = `0 0,${drift.toFixed(1)}px ${(drift * 0.6).toFixed(1)}px`;
      all.style.maskSize = `auto,${grainSize}px`;
    }
    return grains || near > 0.01 || grainy > 0.01;
  };
}

/** The engine for the effects that draw the text in several copies. */
export const createBands = (look: TextDecodeLook, scrambled: boolean): TextDecodeEngine =>
  createTextDecode(look, scrambled, { place: placer() });
