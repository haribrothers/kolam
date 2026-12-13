"use client";

import { Tabs, TabsList, TabsPanel, TabsTab } from "../tabs";
import { Direction, type DirectionProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { dir: "ltr" };

const words = {
  ltr: { sections: "Project sections", tabs: ["Overview", "Activity", "Settings"] },
  rtl: { sections: "أقسام المشروع", tabs: ["نظرة عامة", "النشاط", "الإعدادات"] },
} as const;

/**
 * One Direction around a row of tabs, whose order and arrow keys follow it, with exactly the
 * props the docs preview sets.
 */
export function DirectionPlayground(props: Partial<DirectionProps>) {
  const dir = props.dir === "rtl" ? "rtl" : "ltr";
  const text = words[dir];
  return (
    <Direction dir="ltr" {...props}>
      <section
        aria-label={text.sections}
        lang={dir === "rtl" ? "ar" : undefined}
        className="flex w-full max-w-md flex-col"
      >
        <Tabs defaultValue="0">
          <TabsList aria-label={text.sections}>
            {text.tabs.map((label, index) => (
              <TabsTab key={label} value={String(index)}>
                {label}
              </TabsTab>
            ))}
          </TabsList>
          {text.tabs.map((label, index) => (
            <TabsPanel
              key={label}
              value={String(index)}
              className="pt-3 text-muted-foreground text-sm"
            >
              {label}
            </TabsPanel>
          ))}
        </Tabs>
      </section>
    </Direction>
  );
}
