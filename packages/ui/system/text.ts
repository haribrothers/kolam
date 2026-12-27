// Splitting text for the text effects without breaking it: words stay whole, a letter is a whole
// grapheme (a Tamil consonant with its vowel sign, an emoji with its skin tone), and scripts whose
// letters join are never pulled apart. The registry build inlines what an effect uses.

/** The letters of a text as readers count them: a vowel sign stays with its consonant. */
export const graphemesOf = (text: string): string[] =>
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? Array.from(
        new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text),
        ({ segment }) => segment,
      )
    : Array.from(text);

/** Scripts written without spaces between words. */
export const unspacedScript =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;

/** Scripts whose letters join into one stroke, so a word of them moves as one piece. */
export const joinedScript =
  /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Mongolian}\p{Script=Nko}]/u;

/** Whether a piece of text is only space. */
export const isSpace = (text: string): boolean => /^\s*$/.test(text);

/**
 * A text as its words and the spaces between them, in order. Punctuation stays with its word, and a
 * run without spaces, as in Thai or Japanese, is cut where its words end.
 */
export const wordsOf = (text: string): string[] => {
  const words: string[] = [];
  for (const run of text.split(/(\s+)/)) {
    if (!run) continue;
    if (!unspacedScript.test(run) || typeof Intl === "undefined" || !("Segmenter" in Intl)) {
      words.push(run);
      continue;
    }
    let first = true;
    const parts = new Intl.Segmenter(undefined, { granularity: "word" }).segment(run);
    for (const { segment, isWordLike } of parts) {
      if (isWordLike || first) words.push(segment);
      else words[words.length - 1] += segment;
      first = false;
    }
  }
  return words;
};

/** A word's letters, or the whole word where its letters join. */
export const lettersOf = (word: string): string[] =>
  joinedScript.test(word) ? [word] : graphemesOf(word);

/**
 * Measures text in an element's own font, in em, or undefined where there is no canvas. Used to give
 * split letters back the kerning they had side by side.
 */
export const textMeasure = (element: Element): ((text: string) => number) | undefined => {
  if (typeof CanvasRenderingContext2D === "undefined") return undefined;
  const pen = document.createElement("canvas").getContext("2d");
  if (!pen) return undefined;
  const style = getComputedStyle(element);
  const size = Number.parseFloat(style.fontSize) || 16;
  pen.font = `${style.fontStyle} ${style.fontWeight} ${size}px ${style.fontFamily}`;
  return (text) => pen.measureText(text).width / size;
};

/** The space each letter needs after it, in em, to sit where it would unsplit. */
export const kerningOf = (
  letters: readonly string[],
  measure: (text: string) => number,
): number[] =>
  letters.map((letter, at) => {
    const next = letters[at + 1];
    if (next === undefined) return 0;
    const pull = measure(letter + next) - measure(letter) - measure(next);
    return Math.abs(pull) < 0.002 ? 0 : Math.round(pull * 1000) / 1000;
  });

/** Sets the kerning of every `[data-word]` in an element on the `[data-letter]`s it holds. */
export const kernLetters = (root: Element): void => {
  const measure = textMeasure(root);
  if (!measure) return;
  for (const word of root.querySelectorAll("[data-word]")) {
    const letters = [...word.querySelectorAll<HTMLElement>("[data-letter]")];
    const pulls = kerningOf(
      letters.map((letter) => letter.dataset.letter ?? ""),
      measure,
    );
    letters.forEach((letter, at) => {
      letter.style.marginInlineEnd = pulls[at] ? `${pulls[at]}em` : "";
    });
  }
};

/** Runs `run` now and again once the page's fonts have loaded. Returns the function that stops it. */
export const withFonts = (run: () => void): (() => void) => {
  let live = true;
  run();
  document.fonts?.ready.then(() => {
    if (live) run();
  });
  return () => {
    live = false;
  };
};
