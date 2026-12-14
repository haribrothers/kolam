import { builtInLook, chromeScroll, seeThroughLayers, tokens } from "@kolamui/tokens";
import { CodeBlock } from "./code-block";
import { glassBackdrops } from "./glass-backdrops";
import { ChromeScrollBox, HintedPicture } from "./glass-surfaces-live";

/** The Glass look's chrome and floating-control values, as the tokens set them. */
function glassValues() {
  const glass = builtInLook(tokens, "glass");
  const scroll = glass ? chromeScroll(glass) : undefined;
  const float = seeThroughLayers(glass?.tokens ?? {}).find((layer) => layer.token === "--float-bg");
  const distance = Number(/(\d+)px\s*$/.exec(scroll?.range ?? "")?.[1] ?? 0);
  return { scroll, distance, float: float ? `${float.percent}%` : "" };
}

/**
 * How the Glass look adapts: a header marked `data-chrome` turning solid as its area scrolls, and
 * the floating toolbar over three pictures, each marked with its backdrop hint. Both are live,
 * drawn with the real tokens inside `data-look="glass"`.
 */
export function GlassSurfaces() {
  const { scroll, distance, float } = glassValues();
  return (
    <div className="not-prose my-6 flex flex-col gap-3" data-slot="glass-surfaces">
      <div className="grid grid-cols-1 gap-3 @xl:grid-cols-2">
        <section
          aria-labelledby="glass-chrome-title"
          data-glass-tile="chrome"
          className="@container flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-4"
        >
          <h3 id="glass-chrome-title" className="font-semibold text-base text-foreground">
            Headers turn solid as you scroll
          </h3>
          {/* Side by side once each sample page has room for its whole header. */}
          <div className="grid grid-cols-1 gap-2.5 @sm:grid-cols-2">
            <figure className="flex min-w-0 flex-col gap-1.5">
              <ChromeScrollBox label="Sample page at the top" />
              <figcaption className="text-muted-foreground text-xs">
                At the top · <span className="font-mono">{scroll?.from}</span>
              </figcaption>
            </figure>
            <figure className="flex min-w-0 flex-col gap-1.5">
              <ChromeScrollBox
                scrolledBy={distance}
                label={`Sample page scrolled ${distance} px`}
              />
              <figcaption className="text-muted-foreground text-xs">
                Scrolled {distance} px · <span className="font-mono">{scroll?.to}</span>
              </figcaption>
            </figure>
          </div>
          <p className="text-muted-foreground text-sm">
            The header follows the scroll position with no script. Browsers without scroll-driven
            animation keep it at {scroll?.fallback}. Chrome inside its own scroll area uses{" "}
            <code className="font-mono">data-chrome="nearest"</code>.
          </p>
          <CodeBlock code="<header data-chrome>…</header>" language="html" collapseAfter={false} />
        </section>
        <section
          aria-labelledby="glass-float-title"
          data-glass-tile="float"
          className="@container flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-4"
        >
          <h3 id="glass-float-title" className="font-semibold text-base text-foreground">
            Tell controls what is behind them
          </h3>
          <div className="grid grid-cols-1 gap-2.5 @min-[21rem]:grid-cols-3">
            {glassBackdrops.map((backdrop) => (
              <figure key={backdrop.id} className="flex min-w-0 flex-col gap-1.5">
                <HintedPicture backdrop={backdrop} />
                <figcaption className="text-muted-foreground text-xs">
                  {backdrop.label} ·{" "}
                  <span className="font-mono text-foreground">{backdrop.hint}</span>
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="text-muted-foreground text-sm">
            Mark the photo or video, not the control. Without a hint, floating controls are the
            popover colour at {float}.
          </p>
          <CodeBlock
            code={'<div data-backdrop="dark">…</div>'}
            language="html"
            collapseAfter={false}
          />
        </section>
      </div>
      <p className="text-muted-foreground text-sm">
        High contrast and reduced transparency make both solid. Only the Glass look uses these
        attributes.
      </p>
    </div>
  );
}
