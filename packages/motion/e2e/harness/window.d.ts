/** Set by the harness page (main.tsx) for tests that pause an animation at a point. */
declare global {
  interface Window {
    runningAnimation(element: Element): Animation | undefined;
  }
}

export {};
