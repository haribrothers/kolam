import { render, waitFor } from "@testing-library/react";
import { CodeBlock } from "../src/code-block";

/**
 * Colours one block before a file's tests run. The first block to highlight loads Shiki and the
 * grammar, which can take many seconds on a busy CI runner; paying that here, with a generous
 * limit, keeps it out of the time any one test waits for its colours.
 */
export async function warmHighlighter(language = "tsx"): Promise<void> {
  const { container, unmount } = render(<CodeBlock language={language} code="const one = 1;" />);
  await waitFor(
    () => {
      if (!container.querySelector("pre span[style]")) throw new Error("not highlighted yet");
    },
    { timeout: 90_000 },
  );
  unmount();
}
