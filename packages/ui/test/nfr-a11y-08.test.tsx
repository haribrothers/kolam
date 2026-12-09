import { primitiveNames } from "@internal/testing";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { Alert } from "../src/alert";
import { Avatar } from "../src/avatar";
import { Badge } from "../src/badge";
import { Meter } from "../src/meter";
import { PrimitivesProvider } from "../src/primitives";
import { Progress } from "../src/progress";
import { Stepper } from "../src/stepper";
import { Toast } from "../src/toast";

/** The words a person can read in the rendered element, without hidden text. */
function visibleWords(element: Element): string {
  const clone = element.cloneNode(true) as Element;
  for (const hidden of clone.querySelectorAll("[aria-hidden=true], .sr-only, [hidden]")) {
    hidden.remove();
  }
  return clone.textContent?.replace(/\s+/g, " ").trim() ?? "";
}

/** Icons drawn in the element, decorative or not. */
const icons = (element: Element) => element.querySelectorAll("svg").length;

describe.each(primitiveNames)("NFR-A11Y-08 status is never colour alone (%s)", (primitive) => {
  const show = (ui: ReactElement) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>).container;

  it.each(["success", "warning", "danger", "info", "accent"] as const)(
    "a %s badge shows its word, with or without a dot",
    (variant) => {
      for (const dot of [false, true]) {
        const badge = show(
          <Badge variant={variant} dot={dot}>
            Paid
          </Badge>,
        ).querySelector("[data-slot=badge]");
        expect(badge && visibleWords(badge)).toBe("Paid");
      }
    },
  );

  it.each(["info", "accent", "success", "warning", "danger"] as const)(
    "a %s alert shows an icon and words",
    (variant) => {
      const alert = show(<Alert variant={variant} title="Payment failed" />).querySelector(
        "[data-slot=alert]",
      );
      expect(alert).not.toBeNull();
      expect(icons(alert as Element)).toBeGreaterThan(0);
      expect(visibleWords(alert as Element)).toContain("Payment failed");
    },
  );

  it.each(["success", "warning", "error", "info", "loading"] as const)(
    "a %s toast shows an icon and words",
    (variant) => {
      const container = show(<Toast variant={variant} title="Theme published" />);
      const icon = container.querySelector("[data-slot=toast-icon]");
      expect(icon && icons(icon), "the status icon").toBeGreaterThan(0);
      expect(visibleWords(container)).toContain("Theme published");
    },
  );

  it("a meter past a threshold says so in words, not only by its colour", () => {
    for (const [value, optimum, words] of [
      [85, undefined, "Nearly full"],
      [100, undefined, "Limit reached"],
      [10, 100, "Running low"],
    ] as const) {
      const meter = show(
        <Meter value={value} low={20} high={80} optimum={optimum} label="Storage" />,
      ).querySelector("[data-slot=meter]");
      expect(meter, `${value}`).not.toBeNull();
      expect(visibleWords(meter as Element), `${value}`).toContain(words);
    }
  });

  it("a progress bar shows its label in words", () => {
    const progress = show(<Progress value={64} label="Uploading" />).querySelector(
      "[data-slot=progress]",
    );
    expect(visibleWords(progress as Element)).toContain("Uploading");
  });

  it("a completed or failed step shows a mark as well as its colour", () => {
    const stepper = show(
      <Stepper
        aria-label="Checkout"
        steps={[
          { label: "Details", status: "complete" },
          { label: "Payment", status: "error", description: "Card was declined" },
          { label: "Review", status: "upcoming" },
        ]}
      />,
    );
    const indicators = [...stepper.querySelectorAll("[data-slot=stepper-indicator]")];
    expect(indicators).toHaveLength(3);
    expect(icons(indicators[0] as Element), "a tick on the complete step").toBeGreaterThan(0);
    expect(visibleWords(indicators[1] as Element), "a mark on the failed step").toBe("!");
    expect(visibleWords(stepper)).toContain("Card was declined");
  });

  it("each presence dot has its own shape, not only its own colour", () => {
    const shape = (status: "online" | "away" | "offline") => {
      const dot = show(<Avatar name="Asha Kumar" status={status} />).querySelector(
        "[data-slot=avatar-status]",
      ) as HTMLElement;
      const classes = dot.className.split(/\s+/);
      return {
        ring: classes.some((c) =>
          /^border-\[length:var\(--avatar-status-border-width,2px\)\]$/.test(c),
        ),
        half: classes.some((c) => /^bg-linear-to-/.test(c)),
      };
    };
    expect(shape("online"), "a filled dot").toEqual({ ring: false, half: false });
    expect(shape("away"), "a half-filled dot").toEqual({ ring: true, half: true });
    expect(shape("offline"), "an empty ring").toEqual({ ring: true, half: false });
  });
});
