import { eachPrimitive } from "@internal/testing";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Message } from "../message";
import { PrimitivesProvider } from "../primitives";
import { Attachment } from ".";
import { AttachmentDemo, samplePicture } from "./attachment.demo";
import { AttachmentInAMessageDemo } from "./attachment.in-a-message.demo";
import { AttachmentStates } from "./attachment.states";

const part = (container: HTMLElement, name: string) =>
  container.querySelector(`[data-slot=${name}]`) as HTMLElement;
const hasClass = (el: Element, name: string) =>
  (el.getAttribute("class") ?? "").split(/\s+/).includes(name);

// Attachment has no primitive of its own; its progress bar is the installed one.
describe.each(eachPrimitive({ "base-ui": Attachment, radix: Attachment }))(
  "US-CMP-49 Attachment (%s)",
  (primitive) => {
    const renderIn = (ui: ReactNode) =>
      render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

    it("shows a 48 px chip with a file icon, the name, the detail and a named remove button", async () => {
      const onRemove = vi.fn();
      const { container } = renderIn(
        <Attachment name="q4-report.pdf" detail="PDF · 2.4 MB" onRemove={onRemove} />,
      );
      const chip = part(container, "attachment-chip");
      for (const name of ["h-12", "border", "border-border", "bg-surface", "rounded-control"]) {
        expect(hasClass(chip, name)).toBe(true);
      }
      // A 32 px tile on the accent tint holds the file icon.
      const preview = part(container, "attachment-preview");
      expect(hasClass(preview, "size-8")).toBe(true);
      expect(hasClass(preview, "bg-accent-subtle")).toBe(true);
      expect(preview.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
      expect(part(container, "attachment-name")).toHaveTextContent("q4-report.pdf");
      expect(part(container, "attachment-detail")).toHaveTextContent("PDF · 2.4 MB");
      const remove = screen.getByRole("button", { name: "Remove q4-report.pdf" });
      await userEvent.click(remove);
      expect(onRemove).toHaveBeenCalledTimes(1);
    });

    it("ends a long name with an ellipsis on one line and keeps it whole for assistive technology", () => {
      const name = "quarterly-business-review-for-the-board-final-version-3.pdf";
      const { container } = renderIn(<Attachment name={name} detail="PDF · 6.1 MB" />);
      const shown = part(container, "attachment-name");
      expect(hasClass(shown, "truncate")).toBe(true);
      expect(shown).toHaveTextContent(name);
      expect(hasClass(part(container, "attachment-chip"), "min-w-0")).toBe(true);
      expect(hasClass(part(container, "attachment"), "max-w-60")).toBe(true);
    });

    it("shows a picture as a 96 px thumbnail with the remove button on its corner", () => {
      const { container } = renderIn(
        <Attachment
          name="offsite-sunset.png"
          kind="image"
          src={samplePicture}
          onRemove={() => {}}
        />,
      );
      const thumbnail = part(container, "attachment-thumbnail");
      expect(hasClass(thumbnail, "size-24")).toBe(true);
      const picture = screen.getByRole("img", { name: "offsite-sunset.png" });
      expect(picture).toHaveAttribute("src", samplePicture);
      const remove = screen.getByRole("button", { name: "Remove offsite-sunset.png" });
      expect(thumbnail).toContainElement(remove);
      for (const name of ["absolute!", "end-1", "top-1"]) expect(hasClass(remove, name)).toBe(true);
    });

    it("shows a picture in a message up to 240 px wide, without a remove button", () => {
      const { container } = renderIn(
        <Attachment name="offsite-sunset.png" kind="image" src={samplePicture} />,
      );
      const picture = screen.getByRole("img", { name: "offsite-sunset.png" });
      expect(hasClass(picture, "w-60")).toBe(true);
      expect(hasClass(picture, "max-w-full")).toBe(true);
      expect(picture).toHaveAttribute("loading", "lazy");
      expect(screen.queryByRole("button")).toBeNull();
      expect(part(container, "attachment-thumbnail")).toBeNull();
    });

    it("reads Uploading · 64% and fills a 3 px accent bar on the track along the bottom", () => {
      const { container } = renderIn(
        <Attachment name="brand-guide.pdf" progress={64} onRemove={() => {}} />,
      );
      expect(part(container, "attachment")).toHaveAttribute("data-state", "uploading");
      expect(part(container, "attachment-detail")).toHaveTextContent("Uploading · 64%");
      const bar = screen.getByRole("progressbar");
      expect(bar).toHaveAttribute("aria-valuenow", "64");
      expect(bar).toHaveAccessibleName(/Uploading brand-guide\.pdf/);
      const progress = part(container, "progress");
      expect(part(container, "attachment-chip")).toContainElement(progress);
      const classes = progress.getAttribute("class") ?? "";
      expect(classes).toMatch(/(^|\s)absolute(\s|$)/);
      expect(classes).toMatch(/(^|\s)bottom-0(\s|$)/);
      expect(classes).toContain("[&_:has(>[data-slot=progress-indicator])]:h-0.75");
      expect(classes).toContain("[&_[data-slot=progress-indicator]]:bg-accent");
      // The label row is read with the bar but hidden from sight.
      expect(classes).toContain(
        "[&>div>:first-child:not(:has([data-slot=progress-indicator]))]:sr-only",
      );
      // The track is the progress bar's own --track.
      const track = part(container, "progress-indicator").parentElement as HTMLElement;
      expect(hasClass(track, "bg-track")).toBe(true);
      expect(part(container, "progress-indicator").getAttribute("style") ?? "").toMatch(/64%/);
    });

    it("announces the upload when it starts and when it ends, not every percent", () => {
      const { rerender } = renderIn(<Attachment name="brand-guide.pdf" progress={10} />);
      const status = screen.getByRole("status");
      expect(status).toHaveTextContent("Uploading brand-guide.pdf started");
      rerender(
        <PrimitivesProvider value={primitive}>
          <Attachment name="brand-guide.pdf" progress={64} />
        </PrimitivesProvider>,
      );
      expect(screen.getByRole("status")).toHaveTextContent("Uploading brand-guide.pdf started");
      rerender(
        <PrimitivesProvider value={primitive}>
          <Attachment name="brand-guide.pdf" progress={100} />
        </PrimitivesProvider>,
      );
      expect(screen.getByRole("status")).toHaveTextContent("Uploading brand-guide.pdf complete");
    });

    it("shows a failed upload with a danger edge, an alert icon and the full message in an alert", () => {
      const { container } = renderIn(
        <Attachment name="logo-hires.png" kind="image" error="Over 10 MB" onRemove={() => {}} />,
      );
      expect(part(container, "attachment")).toHaveAttribute("data-state", "error");
      expect(hasClass(part(container, "attachment-chip"), "border-danger")).toBe(true);
      const preview = part(container, "attachment-preview");
      expect(hasClass(preview, "bg-danger-subtle")).toBe(true);
      expect(hasClass(preview, "text-danger-text")).toBe(true);
      expect(preview.querySelector("svg")).not.toBeNull();
      const detail = part(container, "attachment-detail");
      expect(detail).toHaveTextContent("Over 10 MB");
      expect(hasClass(detail, "text-danger-text")).toBe(true);
      const alert = screen.getByRole("alert");
      expect(alert).toHaveTextContent("Couldn't upload logo-hires.png. The file is over 10 MB.");
      expect(hasClass(alert, "text-danger-text")).toBe(true);
      // Still removable, so the person can take it away and try another file.
      expect(screen.getByRole("button", { name: "Remove logo-hires.png" })).toBeVisible();
    });

    it("takes a message of its own for a failed upload", () => {
      renderIn(
        <Attachment name="contract.docx" error="Not supported">
          Couldn't upload contract.docx. Save it as a PDF and add it again.
        </Attachment>,
      );
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Couldn't upload contract.docx. Save it as a PDF and add it again.",
      );
    });

    it("is read only without onRemove, and with href the name is a link that opens the file", () => {
      const { container } = renderIn(
        <Attachment name="invoice-0042.pdf" detail="PDF · 180 KB" href="/files/invoice-0042.pdf" />,
      );
      expect(screen.queryByRole("button")).toBeNull();
      const link = screen.getByRole("link", { name: "invoice-0042.pdf" });
      expect(link).toHaveAttribute("href", "/files/invoice-0042.pdf");
      expect(part(container, "attachment-chip")).toContainElement(link);
      // The link covers the whole chip, so a tap anywhere on it opens the file.
      expect(link.getAttribute("class") ?? "").toMatch(/after:absolute/);
    });

    it("makes a read-only picture with href a link named by the file", () => {
      renderIn(
        <Attachment name="offsite-sunset.png" kind="image" src={samplePicture} href="#offsite" />,
      );
      const link = screen.getByRole("link", { name: "offsite-sunset.png" });
      expect(link).toHaveAttribute("href", "#offsite");
      expect(within(link).getByRole("img")).toBeInTheDocument();
    });

    it("tints a picture's tile with the info colour", () => {
      const { container } = renderIn(
        <Attachment name="screen.png" kind="image" detail="PNG · 820 KB" />,
      );
      expect(hasClass(part(container, "attachment-preview"), "bg-info-subtle")).toBe(true);
    });

    it("wraps several attachments onto more lines in a narrow row", () => {
      renderIn(<AttachmentStates />);
      const row = screen.getByTestId("attachment-row");
      expect(hasClass(row, "flex-wrap")).toBe(true);
      expect(row.querySelectorAll("[data-slot=attachment]")).toHaveLength(3);
    });

    it("sits in a message's attachments slot and wraps there too", () => {
      const { container } = renderIn(
        <Message
          role="user"
          content="What changed in this report?"
          attachments={<Attachment name="q4-report.pdf" detail="PDF · 2.4 MB" />}
        />,
      );
      const slot = part(container, "message-attachments");
      expect(slot).toContainElement(part(container, "attachment"));
      expect(hasClass(slot, "flex-wrap")).toBe(true);
    });

    it("removes a file from the prompt in the demo", async () => {
      renderIn(<AttachmentDemo />);
      await userEvent.click(screen.getByRole("button", { name: "Remove q4-report.pdf" }));
      expect(screen.queryByText("q4-report.pdf")).toBeNull();
      expect(screen.getByRole("button", { name: "Remove brand-guide.pdf" })).toBeVisible();
    });

    it("has no axe violations on the demos and the states sheet", async () => {
      for (const ui of [
        <AttachmentDemo key="d" />,
        <AttachmentInAMessageDemo key="m" />,
        <AttachmentStates key="s" />,
      ]) {
        const { container, unmount } = renderIn(ui);
        expect((await axe(container)).violations).toEqual([]);
        unmount();
      }
    });
  },
);
