import { PulliReveal } from ".";

/** A small landscape, drawn here so the demo needs no file of its own. */
const picture = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320"><rect width="480" height="320" fill="white"/><circle cx="350" cy="90" r="46" fill="gray"/><path d="M0 230Q120 120 240 220T480 190V320H0Z" fill="dimgray"/><path d="M0 280Q160 200 300 270T480 260V320H0Z" fill="black"/></svg>',
)}`;

export function PulliRevealDemo() {
  return <PulliReveal src={picture} alt="Hills under a low sun" className="aspect-3/2 max-w-md" />;
}
