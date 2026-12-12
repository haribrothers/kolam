import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@internal/ui/components/table";
import { builtInMotionPresets } from "@kolamui/schema";
import { tokens } from "@kolamui/tokens";
import reference from "kolamui/reference.json" with { type: "json" };
import Link from "next/link";
import type { ReactNode } from "react";
import { proseLink } from "@/components/site/styles";
import {
  momentsExample,
  motionMomentRows,
  motionSchemeRows,
  motionTokenRows,
  type OwnPresetSample,
  ownPresetModel,
  presetGalleryHref,
} from "@/lib/motion-docs";
import { CodeBlock } from "./code-block";
import { MotionSchemesPlayer } from "./motion-schemes";
import { OwnPresetTile, PresetList, PresetTiles } from "./motion-tiles";

const usage = `import { Motion, MotionList } from "@/components/motion"

<Motion preset="fade-up">
  <Card>…</Card>
</Motion>

<MotionList preset="fade-up" stagger="fast">
  {items.map((i) => <Row key={i.id} {...i} />)}
</MotionList>`;

/** "Use a preset": tiles that play on hover, focus or click, the code, and every preset by group. */
export function UsePreset() {
  return (
    <div className="not-prose my-6 flex flex-col gap-6">
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 @3xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          <PresetTiles />
          <p className="text-muted-foreground text-sm">
            Hover, focus or click a tile to play it once.
          </p>
          <Link href={presetGalleryHref} className={`${proseLink} w-fit text-sm`}>
            See all presets →
          </Link>
        </div>
        <CodeBlock code={usage} language="tsx" collapseAfter={false} />
      </div>
      <PresetList />
    </div>
  );
}

/** Every motion token, generated from `@kolamui/tokens` when the site builds. */
export function MotionTokens() {
  return (
    <div className="not-prose my-6">
      <Table aria-label="Motion tokens">
        <TableHeader>
          <TableRow>
            <TableHead>Token</TableHead>
            <TableHead>Value</TableHead>
            <TableHead>Used by</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {motionTokenRows(tokens).map((row) => (
            <TableRow key={row.token} data-token={row.name}>
              <TableCell className="whitespace-nowrap font-mono text-xs">{row.token}</TableCell>
              <TableCell className="whitespace-nowrap font-mono text-muted-foreground text-xs">
                {row.value}
              </TableCell>
              <TableCell className="min-w-56">{row.usedBy}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** The motion schemes, generated from `@kolamui/tokens`, each with a Play button for the stage. */
export function MotionSchemes() {
  return <MotionSchemesPlayer rows={motionSchemeRows(tokens)} />;
}

/** Every motion moment token, generated from `@kolamui/tokens`, beside an example override. */
export function MotionMoments() {
  return (
    <div className="not-prose @container my-6">
      <div className="grid items-start gap-4 @4xl:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)]">
        <Table aria-label="Motion moments">
          <TableHeader>
            <TableRow>
              <TableHead>Token</TableHead>
              <TableHead>Default</TableHead>
              <TableHead className="hidden @xl:table-cell">Used by</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {motionMomentRows(tokens).map((row) => (
              <TableRow key={row.token} data-token={row.name}>
                <TableCell className="align-top font-mono text-xs">
                  <span className="flex flex-col gap-0.5">
                    <span className="whitespace-nowrap">{row.token}</span>
                    {/* On a narrow column what it's for sits under the token. */}
                    <span className="whitespace-normal font-sans text-muted-foreground @xl:hidden">
                      {row.usedBy}
                    </span>
                  </span>
                </TableCell>
                <TableCell className="whitespace-nowrap align-top font-mono text-muted-foreground text-xs">
                  {row.value}
                </TableCell>
                <TableCell className="hidden @xl:table-cell min-w-48 whitespace-normal align-top">
                  {row.usedBy}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <CodeBlock code={momentsExample} language="css" collapseAfter={false} />
      </div>
    </div>
  );
}

const note = "text-muted-foreground text-sm";
const inlineCode = "font-mono text-foreground text-xs";

function Sample({ sample, id }: { sample: OwnPresetSample; id: string }) {
  return (
    <CodeBlock
      code={sample.code}
      language={sample.language}
      title={sample.title}
      collapseAfter={false}
      size="sm"
      data-sample={id}
    />
  );
}

/** One numbered step: its number, its title, then its code and a line about it. */
function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-3 gap-y-1">
      <span
        aria-hidden="true"
        className="grid size-6 place-items-center rounded-full bg-muted font-semibold text-foreground text-xs"
      >
        {number}
      </span>
      <h3 className="font-semibold text-foreground text-sm leading-6">{title}</h3>
      <div className="col-start-2 flex flex-col gap-2">{children}</div>
    </li>
  );
}

/**
 * "Make your own preset": the four steps with the files `kolam motion new` really writes, a tile
 * that plays the example preset, and notes on springs, the checks and sharing. The samples come
 * from the CLI's own definitions (`kolamui/reference.json`).
 */
export function OwnPreset() {
  const model = ownPresetModel(reference.motionPreset);
  const standard = tokens.motion.schemes.standard;
  return (
    <div className="not-prose @container my-6" data-slot="own-preset">
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 @3xl:grid-cols-[repeat(2,minmax(0,1fr))]">
        <ol aria-label="Steps" className="flex min-w-0 list-none flex-col gap-5">
          <Step number={1} title="Create it">
            <Sample sample={model.create} id="create" />
            <p className={note}>
              Writes two files in your <code className={inlineCode}>lib</code> folder and imports
              the CSS into your stylesheet.
            </p>
          </Step>
          <Step number={2} title="Shape the movement">
            <Sample sample={model.css} id="css" />
            <p className={note}>
              Edit the keyframes. Keep the tokens, so the preset follows the motion scheme.
            </p>
          </Step>
          <Step number={3} title="Name it">
            <Sample sample={model.module} id="module" />
          </Step>
          <Step number={4} title="Use it">
            <Sample sample={model.use} id="use" />
            <p className={note}>
              Import the file once, where your app starts. Your editor now offers{" "}
              <code className={inlineCode}>{model.name}</code> next to the{" "}
              {builtInMotionPresets.length} built-in names.
            </p>
          </Step>
        </ol>
        <div className="flex min-w-0 flex-col gap-3">
          <OwnPresetTile timing={`${standard["duration-base"]} · ease-enter`} />
          <p className={note}>
            The example preset. Hover, focus or click to play it once. With reduced motion it fades.
          </p>
          <h3 className="mt-2.5 font-semibold text-foreground text-sm">Springs</h3>
          <Sample sample={model.spring} id="spring" />
          <p className={note}>
            Plays on <code className={inlineCode}>--spring-bouncy</code>, like{" "}
            <code className={inlineCode}>pop</code>. No CSS file needed.
          </p>
          <h3 className="mt-2.5 font-semibold text-foreground text-sm">Checks</h3>
          <Sample sample={model.check} id="check" />
          <p className={note}>
            A missing reduced form or a built-in name fails the check. A raw duration warns and
            names the nearest token.
          </p>
          <h3 className="mt-2.5 font-semibold text-foreground text-sm">Share it</h3>
          <p className={note}>
            Publish a preset as a registry item of kind{" "}
            <code className={inlineCode}>motion-preset</code>.{" "}
            <code className={inlineCode}>kolam add @acme/drop-in</code> writes the same two files
            and imports the CSS.
          </p>
        </div>
      </div>
    </div>
  );
}
