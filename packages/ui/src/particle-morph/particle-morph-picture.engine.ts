// Reads a drawing, a picture or a word into places for particles, on a canvas of its own.
import { gridPlaces, type Mask, type Places, samplePlaces } from "./particle-morph-sample.engine";

/** What the particles make: one drawing as markup or an address, or one short word. */
export interface Subject {
  text: string;
  /** The word's font, as the page shows it. */
  font: string;
  shape: string;
  /** Px between two dots of a word. */
  density: number;
}

/** How much of the stage a drawing and a word fill. */
const fills = { shape: 0.86, wide: 0.9, tall: 0.62 } as const;
/** Pixels of the mask along a drawing's longer side: enough for a place to be exact to half a px. */
const detail = 420;

const load = (address: string) =>
  new Promise<HTMLImageElement>((done, fail) => {
    const picture = new Image();
    if (!address.startsWith("data:")) picture.crossOrigin = "anonymous";
    picture.onload = () => done(picture);
    picture.onerror = () => fail(new Error("The particles' shape can't be read."));
    picture.src = address;
  });

/** An address for a drawing: its markup as a data address, and any other text as it is. */
export const addressOf = (shape: string): string => {
  if (!shape.trimStart().startsWith("<")) return shape;
  const known = /xmlns=/.test(shape)
    ? shape
    : shape.replace(/<(svg)\b/, '<$1 xmlns="http://www.w3.org/2000/svg"');
  return `data:image/svg+xml,${encodeURIComponent(known)}`;
};

const penOn = (width: number, height: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(width));
  canvas.height = Math.max(1, Math.ceil(height));
  return canvas.getContext("2d", { willReadFrequently: true });
};
const maskOf = (pen: CanvasRenderingContext2D): Mask => {
  const { width, height } = pen.canvas;
  const { data } = pen.getImageData(0, 0, width, height);
  const alpha = new Uint8Array(width * height);
  for (let i = 0; i < alpha.length; i += 1) alpha[i] = data[i * 4 + 3] ?? 0;
  return { alpha, width, height };
};

/** From the mask's pixels to px from the middle of the stage. */
const centred = (places: Places, mask: Mask, scale: number): Places => {
  const out = Float32Array.from(places);
  for (let i = 0; i < out.length; i += 3) {
    out[i] = ((out[i] ?? 0) - mask.width / 2) * scale;
    out[i + 1] = ((out[i + 1] ?? 0) - mask.height / 2) * scale;
  }
  return out;
};

/** A drawing's places, 1 from one side of its longer half to the other: laid out once for any size. */
const shapes = new Map<string, Promise<Places>>();
const shapePlaces = (shape: string, count: number) => {
  const key = `${count} ${shape}`;
  const known = shapes.get(key);
  if (known) return known;
  const work = load(addressOf(shape)).then((picture) => {
    const [wide, tall] = [picture.naturalWidth || 300, picture.naturalHeight || 300];
    const scale = detail / Math.max(wide, tall);
    const pen = penOn(wide * scale, tall * scale);
    if (!pen) return new Float32Array(0);
    pen.drawImage(picture, 0, 0, pen.canvas.width, pen.canvas.height);
    const mask = maskOf(pen);
    const places = samplePlaces(mask, count);
    // The empty margin round a drawing doesn't count: what is drawn is centred and fills the stage.
    let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
    for (let i = 0; i < places.length; i += 3) {
      const [x, y] = [places[i] ?? 0, places[i + 1] ?? 0];
      [left, right] = [Math.min(left, x), Math.max(right, x)];
      [top, bottom] = [Math.min(top, y), Math.max(bottom, y)];
    }
    const size = Math.max(right - left, bottom - top) || 1;
    for (let i = 0; i < places.length; i += 3) {
      places[i] = ((places[i] ?? 0) - (left + right) / 2) / size;
      places[i + 1] = ((places[i + 1] ?? 0) - (top + bottom) / 2) / size;
    }
    return places;
  });
  // A few are kept, so a loop of shapes is worked out once.
  if (shapes.size > 12) shapes.clear();
  shapes.set(key, work);
  work.catch(() => shapes.delete(key));
  return work;
};

const wordPlaces = (
  { text, font, density }: Subject,
  count: number,
  [width, height]: readonly [number, number],
) => {
  const pen = penOn(width, height);
  if (!pen) return new Float32Array(0);
  const set = (size: number) => {
    pen.font = font.replace("1px", `${size}px`);
    return pen.measureText(text);
  };
  const { width: said } = set(100);
  const size = Math.min((width * fills.wide * 100) / (said || 1), height * fills.tall);
  const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = set(size);
  pen.textAlign = "center";
  pen.textBaseline = "alphabetic";
  pen.fillText(text, width / 2, height / 2 + (up - down) / 2);
  const mask = maskOf(pen);
  return centred(gridPlaces(mask, density, count), mask, 1);
};

/** Where `count` particles go to make the subject on a stage of this size. */
export async function placesFor(
  subject: Subject,
  count: number,
  box: readonly [number, number],
): Promise<Places> {
  if (subject.text) return wordPlaces(subject, count, box);
  if (!subject.shape) return new Float32Array(0);
  const places = await shapePlaces(subject.shape, count);
  const size = Math.min(box[0], box[1]) * fills.shape;
  return places.map((value, i) => (i % 3 === 2 ? value : value * size));
}

/**
 * The markup of a drawing on the page, with the colours and lines its classes give it written out,
 * so it looks the same where the page's styles don't reach.
 */
export const markupOf = (drawing: SVGSVGElement): string => {
  const copy = drawing.cloneNode(true) as SVGSVGElement;
  const { width, height } = drawing.viewBox?.baseVal ?? { width: 0, height: 0 };
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", String(width || 120));
  copy.setAttribute("height", String(height || 120));
  const [from, to] = [drawing, copy].map((one) => [one, ...one.querySelectorAll("*")]);
  from?.forEach((node, i) => {
    const seen = getComputedStyle(node);
    const written = to?.[i];
    for (const name of ["fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin"]) {
      const value = seen.getPropertyValue(name);
      if (value) written?.setAttribute(name, value);
    }
    written?.removeAttribute("class");
    written?.removeAttribute("style");
  });
  return new XMLSerializer().serializeToString(copy);
};
