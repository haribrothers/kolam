import { describe, expect, it } from "vitest";
import { captureInitOutputs } from "../../scripts/init-output";
import { copyTextOf } from "./copy-text";
import {
  componentsFolder,
  guideTabLabels,
  type InitOutputs,
  manualKolamJson,
  uiAlias,
  visibleGuideTabs,
} from "./init-output";

const notDetected = (framework: string) => ({ framework, detected: false });

describe("US-SITE-12 Follow the installation guide for my framework", () => {
  it("shows Next.js, Vite, React Router and Manual, and an Astro or TanStack Start tab only once init detects it", () => {
    const today = {
      frameworks: {
        next: { framework: "next", detected: true },
        vite: { framework: "vite", detected: true },
        "react-router": { framework: "react-router", detected: true },
        astro: notDetected("astro"),
        "tanstack-start": notDetected("tanstack-start"),
      },
    } as InitOutputs;
    expect(visibleGuideTabs(today).map((tab) => guideTabLabels[tab])).toEqual([
      "Next.js",
      "Vite",
      "React Router",
      "Manual",
    ]);
    const later = {
      frameworks: { ...today.frameworks, astro: { framework: "astro", detected: true } },
    } as InitOutputs;
    expect(visibleGuideTabs(later)).toContain("astro");
    expect(visibleGuideTabs(later)).not.toContain("tanstack-start");
  });

  it("records the real kolam init --yes output of each framework from the CLI", async () => {
    const outputs = await captureInitOutputs();
    expect(outputs.command).toBe("npx kolamui@latest init --yes");
    expect(outputs.frameworks.next.detected).toBe(true);
    expect(outputs.frameworks.vite.detected).toBe(true);
    expect(outputs.frameworks["react-router"].detected).toBe(true);
    // The CLI can't tell these apart yet, so their tabs stay hidden.
    expect(outputs.frameworks.astro.detected).toBe(false);
    expect(outputs.frameworks["tanstack-start"].detected).toBe(false);

    const next = outputs.frameworks.next;
    expect(next.lines?.[0]).toMatch(/^kolam \d+\.\d+\.\d+/);
    expect(next.lines).toContain("✔ Import alias @/* → ./*");
    expect(next.lines?.some((line) => /^✔ Next\.js \d+ \(App Router\)/.test(line))).toBe(true);
    expect(next.lines?.at(-1)).toBe("Done. Add your first component: npx kolamui add button");
    expect(next.themeBlock).toMatch(/^\/\* kolam:theme kolam \*\//);
    expect(next.install).toMatch(/^npm install clsx tailwind-merge tailwind-variants/);
    expect(componentsFolder(next)).toBe("components/ui/");
    expect(componentsFolder(outputs.frameworks.vite)).toBe("src/components/ui/");
    expect(componentsFolder(outputs.frameworks["react-router"])).toBe("app/components/ui/");
    expect(uiAlias(outputs.frameworks["react-router"])).toBe("~/components/ui");
  }, 60_000);

  it("writes a minimal TypeScript kolam.json for the manual setup, with no tsx key", async () => {
    const outputs = await captureInitOutputs();
    const config = JSON.parse(manualKolamJson(outputs.frameworks.vite));
    expect(config).not.toHaveProperty("tsx");
    expect(config).not.toHaveProperty("kolam");
    expect(config).not.toHaveProperty("ai");
    expect(config.tailwind).toEqual({ css: "src/index.css" });
    expect(config.aliases).toEqual({ ui: "@/components/ui", lib: "@/lib" });
  }, 60_000);

  it("copies a command without the $ prompt, and only the commands of a terminal block", () => {
    expect(copyTextOf("npx kolamui add button dialog")).toBe("npx kolamui add button dialog");
    expect(
      copyTextOf("$ npx kolamui@latest init --yes\nkolam 1.0.0\n✔ Next.js 16 (App Router)\n"),
    ).toBe("npx kolamui@latest init --yes");
    expect(copyTextOf("$ cd my-app\n$ npm install\nadded 3 packages")).toBe(
      "cd my-app\nnpm install",
    );
    expect(copyTextOf('import { Button } from "@/components/ui/button";\n')).toBe(
      'import { Button } from "@/components/ui/button";',
    );
  });
});
