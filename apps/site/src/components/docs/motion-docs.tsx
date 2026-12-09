import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@internal/ui/components/table";
import { tokens } from "@kolamui/tokens";
import Link from "next/link";
import { proseLink } from "@/components/site/styles";
import {
  momentsExample,
  motionMomentRows,
  motionSchemeRows,
  motionTokenRows,
  presetGalleryHref,
} from "@/lib/motion-docs";
import { CodeBlock } from "./code-block";
import { MotionSchemesPlayer } from "./motion-schemes";
import { PresetList, PresetTiles } from "./motion-tiles";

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
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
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
