"use client";

import { type CSSProperties, useId, useRef, useState } from "react";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { expandingRowPresets } from "./presets";
import { type ExpandingRowProps, expandingRowStyles } from "./styles";

/**
 * A row of picture panels, one wide and the others slim. The one under the pointer, with focus or
 * tapped widens while the others narrow; its picture slides against the edge and its caption
 * follows. Under 640 px the panels go one above another. With reduced motion it changes at once.
 */
export function ExpandingRow(props: ExpandingRowProps) {
  const {
    items,
    label = "Gallery",
    trigger = "hover",
    orientation = "horizontal",
    expandTo = 52,
    defaultOpen = 0,
    gap = 8,
    radius = 16,
    parallax = 0.5,
    labels = true,
    greyscale = false,
    onChange,
    className,
    style,
    ref,
    ...rest
  } = withPreset<ExpandingRowProps>(props, expandingRowPresets);
  const root = useRef<HTMLDivElement | null>(null);
  const still = useStill(root);
  const id = useId();
  const last = items.length - 1;
  const [chosen, setChosen] = useState<number | undefined>(undefined);
  // Until someone opens a panel, the one asked for is open; asking for another opens that one.
  const [asked, setAsked] = useState(defaultOpen);
  if (asked !== defaultOpen) {
    setAsked(defaultOpen);
    setChosen(undefined);
  }
  const open = Math.min(last, Math.max(0, Math.round(chosen ?? defaultOpen)));
  const widen = (panel: number) => {
    setChosen(panel);
    if (panel !== open) onChange?.(panel);
  };
  const styles = expandingRowStyles({ orientation, greyscale, still });
  const share = Math.min(0.8, Math.max(0.3, expandTo / 100));

  return (
    <div
      {...rest}
      ref={shareRef(root, ref)}
      data-slot="expanding-row"
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
      style={{ "--row-open": last > 0 ? share * 100 : 100, ...style } as CSSProperties}
    >
      <ul aria-label={label} className={styles.list()} style={{ gap }}>
        {items.map((item, panel) => {
          const wide = panel === open;
          // A slim panel's picture rests to the side it opens from.
          const shift = wide ? 0 : Math.sign(panel - open) * parallax * 12;
          return (
            <li
              key={`${panel} ${item.title}`}
              data-open={wide ? "" : undefined}
              className={styles.panel()}
              style={
                {
                  // What the wide panel and the gaps leave is shared by the slim ones.
                  "--panel-share": wide ? (last ? share * 100 : 100) : ((1 - share) * 100) / last,
                  "--panel-less": wide ? "0px" : `${gap}px`,
                  borderRadius: radius,
                } as CSSProperties
              }
              onPointerEnter={(event) => {
                if (trigger === "hover" && event.pointerType === "mouse") widen(panel);
              }}
            >
              <img
                src={item.src}
                alt={item.alt}
                draggable={false}
                decoding="async"
                className={styles.picture()}
                style={{ "--row-shift": `${shift.toFixed(1)}%` } as CSSProperties}
              />
              <span aria-hidden="true" className={styles.shade()} />
              <button
                type="button"
                aria-label={item.title}
                aria-expanded={wide}
                aria-controls={`${id}-${panel}`}
                className={styles.button()}
                onClick={() => widen(panel)}
                onFocus={() => widen(panel)}
              />
              {labels ? (
                <span aria-hidden="true" className={styles.label()}>
                  {item.label ?? item.title}
                </span>
              ) : null}
              <div id={`${id}-${panel}`} className={styles.caption()}>
                <p className={styles.title()}>{item.title}</p>
                {item.text ? <p className={styles.text()}>{item.text}</p> : null}
                {item.href ? (
                  <a href={item.href} className={styles.link()}>
                    {item.action ?? `See ${item.title}`}
                  </a>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
