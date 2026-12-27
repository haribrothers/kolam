import { afterEach } from "vitest";

/** One animation an effect asked the browser for. */
export interface Played {
  node: Element;
  frames: Keyframe[];
  options: KeyframeAnimationOptions;
  /** What the effect got back, to pause, end or read. */
  animation: {
    playState: string;
    playbackRate: number;
    currentTime: number;
    onfinish: (() => void) | null;
  };
}

const fresh = {
  animate: Element.prototype.animate,
  getAnimations: Element.prototype.getAnimations,
};

/**
 * jsdom has no Web Animations. This stands in for them and keeps a list of what was played, until
 * the end of the test. Nothing moves: `finish` ends an animation as its last frame would.
 */
export function recordAnimations(): Played[] {
  const played: Played[] = [];
  Element.prototype.animate = function (this: Element, frames, options) {
    const animation = {
      playState: "running",
      playbackRate: 1,
      currentTime: 0,
      onfinish: null,
      cancel() {
        this.playState = "idle";
      },
      pause() {
        this.playState = "paused";
      },
      play() {
        this.playState = "running";
      },
    };
    played.push({
      node: this,
      frames: frames as Keyframe[],
      options: options as KeyframeAnimationOptions,
      animation,
    });
    return animation as unknown as Animation;
  };
  Element.prototype.getAnimations = function (this: Element, { subtree } = {}) {
    return played
      .filter(({ node, animation }) => {
        const within = node === this || (subtree && this.contains(node));
        return within && animation.playState !== "idle";
      })
      .map(({ animation }) => animation as unknown as Animation);
  };
  return played;
}

afterEach(() => Object.assign(Element.prototype, fresh));
