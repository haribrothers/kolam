"use client";

import { useState } from "react";
import { ChevronRightIcon, StarIcon } from "../../demo/icons";
import { Button } from "../button";
import { DropdownMenu, DropdownMenuItem, DropdownMenuSub } from "../dropdown-menu";
import { Slider } from "../slider";
import { Tabs, TabsList, TabsPanel, TabsTab } from "../tabs";
import { Direction } from ".";

const words = {
  ltr: {
    sections: "Project sections",
    tabs: ["Overview", "Activity", "Settings"],
    options: "Options",
    rename: "Rename",
    move: "Move to",
    places: ["Inbox", "Archive"],
  },
  rtl: {
    sections: "أقسام المشروع",
    tabs: ["نظرة عامة", "النشاط", "الإعدادات"],
    options: "خيارات",
    rename: "إعادة التسمية",
    move: "نقل إلى",
    places: ["البريد الوارد", "الأرشيف"],
  },
} as const;

/** Tabs and a menu with a submenu, whose arrow keys follow the reading direction. */
function Controls({ dir }: { dir: "ltr" | "rtl" }) {
  const text = words[dir];
  return (
    <>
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
      <div>
        <DropdownMenu trigger={<Button variant="outline">{text.options}</Button>}>
          <DropdownMenuItem>{text.rename}</DropdownMenuItem>
          <DropdownMenuSub label={text.move}>
            {text.places.map((place) => (
              <DropdownMenuItem key={place}>{place}</DropdownMenuItem>
            ))}
          </DropdownMenuSub>
        </DropdownMenu>
      </div>
    </>
  );
}

function Member({ name, title, testId }: { name: string; title: string; testId: string }) {
  return (
    <a
      href="#member"
      data-testid={testId}
      className="flex items-center gap-3 rounded-card border border-border bg-surface ps-3 pe-4 py-2.5 text-start"
    >
      <span
        data-testid={`${testId}-avatar`}
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-subtle font-semibold text-accent-text text-xs"
      >
        AK
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-medium text-sm">{name}</span>
        <span className="text-muted-foreground text-xs">{title}</span>
      </span>
      <span data-testid={`${testId}-star`} className="flex size-icon-md text-muted-foreground">
        <StarIcon />
      </span>
      <span data-testid={`${testId}-chevron`} className="flex size-icon-md text-muted-foreground">
        <ChevronRightIcon />
      </span>
    </a>
  );
}

export function DirectionDemo() {
  const [ltrVolume, setLtrVolume] = useState<number[]>([40]);
  const [rtlVolume, setRtlVolume] = useState<number[]>([40]);
  return (
    <div className="grid max-w-3xl gap-8 sm:grid-cols-2">
      <Direction dir="ltr">
        <section aria-label="Left to right" className="flex flex-col gap-6">
          <Member name="Asha Kumar" title="Owner" testId="ltr-member" />
          <div className="flex flex-col gap-2">
            <span id="ltr-volume" className="font-medium text-sm">
              Volume {ltrVolume[0]}
            </span>
            <Slider
              aria-labelledby="ltr-volume"
              value={ltrVolume}
              onValueChange={(next) => setLtrVolume(next as number[])}
            />
          </div>
          <Controls dir="ltr" />
        </section>
      </Direction>
      <Direction dir="rtl">
        <section aria-label="من اليمين إلى اليسار" lang="ar" className="flex flex-col gap-6">
          <Member name="آشا كومار" title="مالكة" testId="rtl-member" />
          <div className="flex flex-col gap-2">
            <span id="rtl-volume" className="font-medium text-sm">
              الصوت {rtlVolume[0]}
            </span>
            <Slider
              aria-labelledby="rtl-volume"
              value={rtlVolume}
              onValueChange={(next) => setRtlVolume(next as number[])}
            />
          </div>
          <Controls dir="rtl" />
        </section>
      </Direction>
    </div>
  );
}
