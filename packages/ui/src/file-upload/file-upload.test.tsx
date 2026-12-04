import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { FileUpload } from ".";
import { formatBytes } from "./file-upload";

const MB = 1024 * 1024;

function sample(name: string, type: string, size: number): File {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

const never = () => new Promise<void>(() => {});

afterEach(() => vi.restoreAllMocks());

describe("FileUpload", () => {
  const dropzone = () => screen.getByRole("button", { name: /^Drop/ });

  it("is a button that opens the file picker with Enter or Space", async () => {
    const click = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    render(<FileUpload multiple onUpload={never} />);
    expect(dropzone()).toHaveAccessibleName("Drop files or browse");
    dropzone().focus();
    await userEvent.keyboard("{Enter}");
    expect(click).toHaveBeenCalledTimes(1);
    await userEvent.keyboard(" ");
    expect(click).toHaveBeenCalledTimes(2);
  });

  it("names the allowed types and size after the call to action", () => {
    render(<FileUpload accept=".png,.jpg,application/pdf" maxSize={10 * MB} onUpload={never} />);
    expect(dropzone()).toHaveAccessibleName("Drop a file or browse PNG, JPG or PDF · up to 10 MB");
  });

  it("says Drop to upload while files are dragged over it", () => {
    render(<FileUpload multiple onUpload={never} />);
    fireEvent.dragEnter(dropzone(), { dataTransfer: { files: [], dropEffect: "none" } });
    expect(dropzone()).toHaveAccessibleName("Drop to upload");
    expect(dropzone()).toHaveAttribute("data-dragging");
    fireEvent.dragLeave(dropzone(), { relatedTarget: document.body });
    expect(dropzone()).toHaveAccessibleName("Drop files or browse");
  });

  it("rejects a file over the size limit without uploading it, while the others upload", () => {
    const onUpload = vi.fn(never);
    render(<FileUpload multiple maxSize={10 * MB} onUpload={onUpload} />);
    const video = sample("video.mov", "video/quicktime", 84 * MB);
    const brief = sample("brief.pdf", "application/pdf", 1.2 * MB);
    fireEvent.drop(dropzone(), { dataTransfer: { files: [video, brief] } });
    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("video.mov84 MBOver the 10 MB limit");
    expect(within(rows[0] as HTMLElement).queryByRole("progressbar")).toBeNull();
    expect(onUpload).toHaveBeenCalledTimes(1);
    expect(onUpload).toHaveBeenCalledWith(brief, expect.any(Function));
    expect(within(rows[1] as HTMLElement).getByRole("progressbar")).toBeInTheDocument();
  });

  it("rejects a type it does not accept, naming the file and the reason", () => {
    const onUpload = vi.fn(never);
    render(<FileUpload multiple accept=".png,.jpg,.pdf" onUpload={onUpload} />);
    fireEvent.drop(dropzone(), {
      dataTransfer: { files: [sample("notes.docx", "application/msword", 2000)] },
    });
    expect(screen.getByRole("listitem")).toHaveTextContent("notes.docx");
    expect(screen.getByRole("listitem")).toHaveTextContent("Only PNG, JPG or PDF files");
    expect(onUpload).not.toHaveBeenCalled();
  });

  it("names the size limit first when a file is both too big and of another type", () => {
    render(<FileUpload multiple accept=".png,.jpg,.pdf" maxSize={10 * MB} onUpload={never} />);
    fireEvent.drop(dropzone(), {
      dataTransfer: { files: [sample("video.mov", "video/quicktime", 84 * MB)] },
    });
    expect(screen.getByRole("listitem")).toHaveTextContent("video.mov84 MBOver the 10 MB limit");
  });

  it("shows each upload's own progress and a remove button named after the file", async () => {
    const reporters: Record<string, (pct: number) => void> = {};
    const onRemove = vi.fn();
    render(
      <FileUpload
        multiple
        onRemove={onRemove}
        onUpload={(file, progress) => {
          reporters[file.name] = progress;
          return never();
        }}
      />,
    );
    const brief = sample("brief.pdf", "application/pdf", 1.2 * MB);
    fireEvent.drop(dropzone(), {
      dataTransfer: { files: [brief, sample("logo.png", "image/png", 240 * 1024)] },
    });
    act(() => {
      reporters["brief.pdf"]?.(40);
      reporters["logo.png"]?.(75);
    });
    expect(screen.getByRole("progressbar", { name: "Uploading brief.pdf" })).toHaveAttribute(
      "aria-valuenow",
      "40",
    );
    expect(screen.getByRole("progressbar", { name: "Uploading logo.png" })).toHaveAttribute(
      "aria-valuenow",
      "75",
    );
    await userEvent.click(screen.getByRole("button", { name: "Remove brief.pdf" }));
    expect(screen.queryByText("brief.pdf")).toBeNull();
    expect(onRemove).toHaveBeenCalledWith(brief);
    expect(screen.getByText("logo.png")).toBeInTheDocument();
  });

  it("marks finished and failed uploads", async () => {
    render(
      <FileUpload
        multiple
        onUpload={(file) =>
          file.name === "bad.pdf" ? Promise.reject(new Error("500")) : Promise.resolve()
        }
      />,
    );
    await act(async () => {
      fireEvent.drop(dropzone(), {
        dataTransfer: {
          files: [
            sample("good.pdf", "application/pdf", 10),
            sample("bad.pdf", "application/pdf", 10),
          ],
        },
      });
    });
    const [good, bad] = screen.getAllByRole("listitem") as [HTMLElement, HTMLElement];
    expect(good).toHaveTextContent("Uploaded");
    expect(within(good).queryByRole("progressbar")).toBeNull();
    expect(bad).toHaveTextContent("Upload failed");
  });

  it("keeps one file when multiple is off", () => {
    render(<FileUpload onUpload={never} />);
    expect(dropzone()).toHaveAccessibleName("Drop a file or browse");
    fireEvent.drop(dropzone(), {
      dataTransfer: { files: [sample("a.pdf", "application/pdf", 1), sample("b.pdf", "", 1)] },
    });
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    fireEvent.drop(dropzone(), {
      dataTransfer: { files: [sample("c.pdf", "application/pdf", 1)] },
    });
    expect(screen.getByRole("listitem")).toHaveTextContent("c.pdf");
  });

  it("adds files picked with the system picker", async () => {
    const onUpload = vi.fn(never);
    const { container } = render(<FileUpload onUpload={onUpload} />);
    const input = container.querySelector("input[type=file]") as HTMLInputElement;
    await userEvent.upload(input, sample("brief.pdf", "application/pdf", 100));
    expect(onUpload).toHaveBeenCalledOnce();
    expect(screen.getByRole("listitem")).toHaveTextContent("brief.pdf");
  });

  it("can be a button only, labelled by its children", () => {
    render(
      <FileUpload variant="button" accept=".csv" onUpload={never}>
        Import contacts
      </FileUpload>,
    );
    const button = screen.getByRole("button", { name: "Import contacts" });
    expect(button).toHaveAccessibleDescription("CSV");
  });

  it("ignores drops and clicks when disabled", async () => {
    const click = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    const onUpload = vi.fn(never);
    render(<FileUpload disabled onUpload={onUpload} />);
    expect(dropzone()).toBeDisabled();
    fireEvent.drop(dropzone(), { dataTransfer: { files: [sample("a.pdf", "", 1)] } });
    await userEvent.click(dropzone());
    expect(onUpload).not.toHaveBeenCalled();
    expect(click).not.toHaveBeenCalled();
  });

  it("formats sizes with short binary units", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(240 * 1024)).toBe("240 kB");
    expect(formatBytes(1.2 * MB)).toBe("1.2 MB");
    expect(formatBytes(84 * MB)).toBe("84 MB");
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <FileUpload accept=".png,.jpg,.pdf" maxSize={10 * MB} multiple onUpload={never} />
        <FileUpload variant="button" onUpload={never} />
      </>,
    );
    fireEvent.drop(screen.getByRole("button", { name: /^Drop files or browse/ }), {
      dataTransfer: {
        files: [
          sample("brief.pdf", "application/pdf", MB),
          sample("video.mov", "video/quicktime", 84 * MB),
        ],
      },
    });
    expect((await axe(container)).violations).toEqual([]);
  });
});
