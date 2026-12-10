"use client";

import { Button } from "@internal/ui/components/button";
import { Input } from "@internal/ui/components/input";
import { RadioGroup, RadioGroupItem } from "@internal/ui/components/radio-group";
import {
  type AvatarShape,
  type AvatarStyle,
  artLineColor,
  generateAvatar,
} from "@kolamui/icons/avatar";
import Link from "next/link";
import { useId, useState } from "react";
import {
  avatarShapes,
  avatarSnippet,
  avatarStyles,
  defaultSeed,
  illustrationsPageUrl,
  sampleNames,
  seedSlug,
} from "@/lib/icon-pages";

/** An avatar drawn from the page's theme: its chart and avatar colours stay CSS variables. */
function Art({
  seed,
  style,
  shape,
  size,
}: {
  seed: string;
  style: AvatarStyle;
  shape: AvatarShape;
  size: number;
}) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0"
      // The generator escapes every value it writes into the SVG.
      dangerouslySetInnerHTML={{
        __html: generateAvatar(seed, { style, shape, size, fontFamily: "var(--font-sans)" }),
      }}
    />
  );
}

/** The avatar as a file: the theme's colours resolved, since a file can't read CSS variables. */
function avatarFile(seed: string, style: AvatarStyle, shape: AvatarShape, size: number): string {
  const computed = getComputedStyle(document.body);
  const value = (name: string) => computed.getPropertyValue(name).trim();
  return generateAvatar(seed, {
    style,
    shape,
    size,
    colors: [1, 2, 3, 4, 5].map((index) => value(`--chart-${index}`)),
    tints: [1, 2, 3].map((index) => value(`--avatar-${index}`)),
    textColor: value("--avatar-foreground") || artLineColor,
    lineColor: artLineColor,
    fontFamily: computed.fontFamily,
  });
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function savePng(svg: string, name: string) {
  const image = new Image();
  image.src = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  canvas.getContext("2d")?.drawImage(image, 0, 0, 512, 512);
  URL.revokeObjectURL(image.src);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (blob) save(blob, name);
}

/**
 * The avatar generator: a seed, a style and a shape make the preview, twelve samples and the
 * code; the current avatar downloads as SVG or a 512 × 512 PNG.
 */
export function AvatarGenerator() {
  const [seed, setSeed] = useState(defaultSeed);
  const [style, setStyle] = useState<AvatarStyle>("kolam");
  const [shape, setShape] = useState<AvatarShape>("circle");
  const seedId = useId();
  const styleId = useId();
  const shapeId = useId();
  const empty = seed.trim() === "";
  const file = `avatar-${seedSlug(seed)}`;

  return (
    <div className="flex flex-col overflow-hidden rounded-card border border-border">
      <div className="flex flex-wrap items-center gap-3 border-border border-b bg-background px-4 py-3">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Back to illustrations"
          render={<Link href={illustrationsPageUrl} />}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="rtl:-scale-x-100"
          >
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
        </Button>
        <h1 className="font-semibold text-base text-foreground">Avatar generator</h1>
        <div className="ms-auto flex gap-2">
          <Button
            variant="outline"
            disabled={empty}
            onClick={() => savePng(avatarFile(seed, style, shape, 512), `${file}.png`)}
          >
            Download PNG
          </Button>
          <Button
            disabled={empty}
            onClick={() =>
              save(
                new Blob([avatarFile(seed, style, shape, 512)], { type: "image/svg+xml" }),
                `${file}.svg`,
              )
            }
          >
            Download SVG
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[18rem_minmax(0,1fr)_21rem]">
        <div className="flex flex-col gap-6 border-border border-b bg-background p-5 lg:border-e lg:border-b-0">
          <div className="flex flex-col gap-2">
            <label htmlFor={seedId} className="font-medium text-foreground text-sm">
              Name or seed
            </label>
            <Input id={seedId} value={seed} onChange={(event) => setSeed(event.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <span id={styleId} className="font-medium text-foreground text-sm">
              Style
            </span>
            <RadioGroup
              aria-labelledby={styleId}
              value={style}
              onValueChange={(next) => setStyle(next as AvatarStyle)}
            >
              {avatarStyles.map((option) => (
                <RadioGroupItem key={option.value} value={option.value} label={option.label} />
              ))}
            </RadioGroup>
          </div>
          <div className="flex flex-col gap-2">
            <span id={shapeId} className="font-medium text-foreground text-sm">
              Shape
            </span>
            <RadioGroup
              aria-labelledby={shapeId}
              value={shape}
              onValueChange={(next) => setShape(next as AvatarShape)}
            >
              {avatarShapes.map((option) => (
                <RadioGroupItem key={option.value} value={option.value} label={option.label} />
              ))}
            </RadioGroup>
          </div>
          <p className="text-muted-foreground text-xs leading-relaxed">
            The same seed always makes the same avatar. Colours come from your theme’s chart
            palette.
          </p>
        </div>

        <div className="flex flex-col items-center justify-center gap-8 bg-background-sunken p-8">
          <div data-testid="avatar-preview" data-seed={seed} data-style={style} data-shape={shape}>
            {empty ? (
              <span className="block size-45 rounded-full border border-border border-dashed" />
            ) : (
              <Art seed={seed} style={style} shape={shape} size={180} />
            )}
          </div>
          <ul aria-label="Samples" className="grid grid-cols-3 gap-x-4 gap-y-3 sm:grid-cols-6">
            {sampleNames.map((name) => (
              <li
                key={name}
                data-testid="avatar-sample"
                className="flex flex-col items-center gap-1.5 text-muted-foreground text-xs"
              >
                <Art seed={name} style={style} shape={shape} size={56} />
                {name}
              </li>
            ))}
          </ul>
        </div>

        <section
          aria-label="Code"
          className="flex flex-col border-border border-t bg-code-surface lg:border-t-0"
        >
          <h2 className="border-code-text/15 border-b px-4 py-3 text-code-comment text-xs">Code</h2>
          <pre className="whitespace-pre-wrap break-words p-4 font-mono text-code-text text-sm leading-relaxed">
            <code data-testid="avatar-code">{avatarSnippet(seed, style, shape)}</code>
          </pre>
        </section>
      </div>
    </div>
  );
}
