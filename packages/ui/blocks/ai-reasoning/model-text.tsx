"use client";

import { Fragment, memo, type ReactNode, useMemo } from "react";

/**
 * Model output as text. It reads a small part of Markdown (paragraphs, lists, code fences, bold,
 * inline code, links and images) and nothing else: raw HTML stays as the characters it is made
 * of, a link works only for http, https and mailto, and a remote image is a link to it, so nothing
 * loads from a URL the model wrote unless the app allows that URL.
 */

/** The URL as written when it is an http, https or mailto link, otherwise null. */
export function safeUrl(url: string | undefined): string | null {
  const trimmed = (url ?? "").trim();
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(trimmed)?.[1]?.toLowerCase();
  return scheme === "http" || scheme === "https" || scheme === "mailto" ? trimmed : null;
}

type Block =
  | { kind: "paragraph"; text: string }
  | { kind: "list"; ordered: boolean; items: string[] }
  | { kind: "code"; code: string; language?: string };

/** Splits the text into paragraphs, lists and fenced code. */
export function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  let paragraph: string[] = [];
  const endParagraph = () => {
    if (paragraph.length > 0) blocks.push({ kind: "paragraph", text: paragraph.join("\n") });
    paragraph = [];
  };
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index] ?? "";
    const fence = /^\s*```\s*([\w+-]*)\s*$/.exec(line);
    if (fence) {
      endParagraph();
      const code: string[] = [];
      index++;
      // A fence still streaming in has no end yet: what came so far is its code.
      while (index < lines.length && !/^\s*```\s*$/.test(lines[index] ?? "")) {
        code.push(lines[index] ?? "");
        index++;
      }
      blocks.push({ kind: "code", code: code.join("\n"), language: fence[1] || undefined });
      continue;
    }
    const item = /^\s*(?:([-*])|(\d+)[.)])\s+(.*)$/.exec(line);
    if (item) {
      endParagraph();
      const ordered = item[2] !== undefined;
      const last = blocks[blocks.length - 1];
      if (last?.kind === "list" && last.ordered === ordered) last.items.push(item[3] ?? "");
      else blocks.push({ kind: "list", ordered, items: [item[3] ?? ""] });
      continue;
    }
    if (line.trim() === "") endParagraph();
    else paragraph.push(line);
  }
  endParagraph();
  return blocks;
}

/** What a `[1]`-style marker becomes; null leaves it as the text it is. */
export type RenderCitation = (number: number) => ReactNode | null;

const inlinePattern =
  /(!?)\[([^\]\n]*)\]\(([^)\s]*)\)|\*\*([^*\n]+)\*\*|`([^`\n]+)`|\[(\d{1,3})\]/g;

/** One paragraph's words, with bold, inline code, links, images and citation markers. */
function inline(
  text: string,
  renderCitation: RenderCitation | undefined,
  styles: ModelTextStyles,
  allowImage: ModelTextProps["allowImage"],
): ReactNode[] {
  const out: ReactNode[] = [];
  let at = 0;
  for (const match of text.matchAll(inlinePattern)) {
    const start = match.index ?? 0;
    if (start > at) out.push(text.slice(at, start));
    const key = `${start}`;
    const [whole, bang, label, href, bold, code, cited] = match;
    if (cited !== undefined) {
      out.push(<Fragment key={key}>{renderCitation?.(Number(cited)) ?? whole}</Fragment>);
    } else if (bold !== undefined) {
      out.push(
        <strong key={key} className="font-semibold">
          {bold}
        </strong>,
      );
    } else if (code !== undefined) {
      out.push(
        <code key={key} className={styles.code}>
          {code}
        </code>,
      );
    } else {
      const url = safeUrl(href);
      if (bang && url && /^https?:/i.test(url) && allowImage?.(url)) {
        out.push(
          <img
            key={key}
            src={url}
            alt={label ?? ""}
            loading="lazy"
            className="my-2 h-auto max-w-full rounded-control"
          />,
        );
        at = start + whole.length;
        continue;
      }
      // Any other image is never drawn from a URL the model wrote: it is a link named by its alt
      // text.
      const name = label || (bang ? url : "") || "";
      out.push(
        url && !(bang && url.toLowerCase().startsWith("mailto:")) ? (
          <a key={key} href={url} target="_blank" rel="noopener noreferrer" className={styles.link}>
            {name || url}
          </a>
        ) : (
          (label ?? whole)
        ),
      );
    }
    at = start + whole.length;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

export interface ModelTextStyles {
  link: string;
  code: string;
}

const defaultStyles: ModelTextStyles = {
  link: "rounded-xs text-accent-text underline underline-offset-2 outline-none hover:no-underline focus-visible:shadow-focus-ring",
  code: "rounded-xs bg-muted px-1 py-0.5 font-mono text-[0.85em]",
};

export interface ModelTextProps {
  text: string;
  /** While true a caret follows the last word. */
  streaming?: boolean;
  /** Turns `[1]`-style markers into citations. */
  renderCitation?: RenderCitation;
  /** Draws a fenced block of code; plain preformatted text without it. */
  renderCode?: (code: string, language?: string) => ReactNode;
  /** Remote images are links named by their alt text unless this returns true for the URL. */
  allowImage?: (url: string) => boolean;
  className?: string;
}

/** One blink of the streaming caret. */
const caretKeyframes = "@keyframes kolam-caret{50%{opacity:0}}";

export function Caret() {
  return (
    <>
      <style href="kolam-caret" precedence="kolam">
        {caretKeyframes}
      </style>
      <span
        aria-hidden="true"
        data-slot="model-text-caret"
        className="ms-0.5 inline-block h-[1.1em] w-0.5 translate-y-0.5 bg-foreground align-baseline animate-[kolam-caret_calc(var(--duration-slower)*2)_step-end_infinite] motion-reduce:animate-none"
      />
    </>
  );
}

/**
 * Model output, read as a little Markdown. Its own memo, so a long thread re-rendering never
 * parses a finished message again.
 */
export const ModelText = memo(function ModelText({
  text,
  streaming = false,
  renderCitation,
  renderCode,
  allowImage,
  className,
}: ModelTextProps) {
  const blocks = useMemo(() => parseBlocks(text), [text]);
  const styles = defaultStyles;
  const caret = streaming ? <Caret /> : null;
  const last = blocks.length - 1;
  return (
    <div data-slot="model-text" className={className}>
      {blocks.map((block, index) => {
        const end = index === last ? caret : null;
        if (block.kind === "code") {
          return (
            <Fragment key={index}>
              {renderCode ? (
                renderCode(block.code, block.language)
              ) : (
                <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-[0.85em]">
                  {block.code}
                </pre>
              )}
              {end}
            </Fragment>
          );
        }
        if (block.kind === "list") {
          const List = block.ordered ? "ol" : "ul";
          return (
            <List key={index} className={block.ordered ? "list-decimal ps-5" : "list-disc ps-5"}>
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex} className="my-0.5">
                  {inline(item, renderCitation, styles, allowImage)}
                  {itemIndex === block.items.length - 1 ? end : null}
                </li>
              ))}
            </List>
          );
        }
        return (
          <p key={index} className="whitespace-pre-line">
            {inline(block.text, renderCitation, styles, allowImage)}
            {end}
          </p>
        );
      })}
      {blocks.length === 0 ? caret : null}
    </div>
  );
});
