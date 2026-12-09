"use client";

import { type BuiltInMotionPreset, Motion, type MotionPreset } from "@kolamui/motion";
import { createContext, type ReactNode, useContext } from "react";
import { Bar, Browser, join, Row } from "../scenes/parts";

/**
 * Each motion preset where it is used, in one small made-up app that every card shares: a sidebar,
 * a header and grey content rows, cropped to the part where the preset plays. Only the element
 * that moves has colour and real words. The scenes are drawn at 284 × 213 px, a gallery card's
 * size on a wide screen, and the card scales them to fit.
 */

interface ScenePlay {
  preset: MotionPreset;
  /** 0 shows the poster frame; each new number plays the preset again from the start. */
  play: number;
}

const PlayContext = createContext<ScenePlay>({ preset: "fade", play: 0 });

/**
 * What moves in a scene. At its poster frame it is a plain element; playing, it is `Motion` with
 * the scene's preset, mounted again for each play so the preset starts from the beginning.
 */
function Moving({
  as = "span",
  className,
  poster,
  playing,
  children,
}: {
  as?: "span" | "div";
  className?: string;
  /** Classes the poster frame adds, such as the first frame of a flash. */
  poster?: string;
  /** Classes it has only while it plays. */
  playing?: string;
  children?: ReactNode;
}) {
  const { preset, play } = useContext(PlayContext);
  if (play === 0) {
    const Element = as;
    return (
      <Element data-moving="" className={join(className, poster)}>
        {children}
      </Element>
    );
  }
  return (
    <Motion key={play} as={as} preset={preset} data-moving="" className={join(className, playing)}>
      {children}
    </Motion>
  );
}

/** The app's window, running off the scene's end and bottom edges. */
function Window({ children }: { children: ReactNode }) {
  return (
    <Browser bleed className="start-4 top-3.5 -end-px -bottom-px">
      <div className="absolute inset-0 flex overflow-hidden">{children}</div>
    </Browser>
  );
}

/** The app's sidebar: its logo and four links. */
function Sidebar() {
  return (
    <div className="flex w-11.5 shrink-0 flex-col gap-2.75 border-muted border-e px-2.75 py-3">
      <span className="size-3 rounded-xs bg-foreground" />
      {["w-5.5", "w-4.5", "w-6", "w-4"].map((width) => (
        <Bar key={width} w={width} />
      ))}
    </div>
  );
}

/** The app's header: the page's title, then `children` and the account at the end. */
function Header({ children }: { children?: ReactNode }) {
  return (
    <div className="flex h-8.5 shrink-0 items-center gap-2 border-muted border-b px-3">
      <Bar w="w-15" tone="title" />
      <span className="ms-auto flex items-center gap-2">
        {children}
        <span className="size-4 rounded-full bg-border" />
      </span>
    </div>
  );
}

/** A page of the app: the sidebar (unless `bare`), the header and the page's content. */
function App({
  bare = false,
  header,
  children,
}: {
  bare?: boolean;
  header?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Window>
      {bare ? null : <Sidebar />}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <Header>{header}</Header>
        {children}
      </div>
    </Window>
  );
}

/** Two small stat cards, their figures in grey. */
function StatCards() {
  return (
    <div className="flex gap-2.5 px-3 pt-3">
      {["first", "second"].map((card) => (
        <span
          key={card}
          className="flex h-16 w-24 shrink-0 flex-col gap-1.75 rounded-control border border-border p-2.25"
        >
          <Bar w="w-10" />
          <Bar w="w-14" h="h-2.5" />
        </span>
      ))}
    </div>
  );
}

/** Four rows of a list. */
function Rows({ className }: { className?: string }) {
  return (
    <div className={join("flex flex-col border-muted border-t", className)}>
      {["w-22.5", "w-17.5", "w-27.5", "w-20"].map((width) => (
        <Row key={width} w={width} />
      ))}
    </div>
  );
}

/** A small dark button. */
function Button({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <span
      className={join(
        "flex h-5 shrink-0 items-center justify-center rounded-sm bg-primary font-medium text-[0.625rem] text-primary-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** A text field, empty. */
function Field({ className }: { className?: string }) {
  return <span className={join("block h-5 rounded-sm border border-border", className)} />;
}

/** The dimmed page behind a sheet or drawer. */
function Scrim() {
  return <span className="absolute inset-0 bg-scrim/20" />;
}

/** A tooltip over the Export button. */
function FadeScene() {
  return (
    <App>
      <StatCards />
      <span className="relative ms-6 mt-6.5 self-start">
        <Button className="w-14.5">Export</Button>
        <Moving className="absolute bottom-[calc(100%+6px)] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-sm bg-primary px-2 py-1.25 text-[0.625rem] text-primary-foreground leading-none">
          Download as CSV
        </Moving>
      </span>
      <Rows className="mt-3" />
    </App>
  );
}

/** The "Theme published" toast in the page's end corner. */
function ToastScene() {
  return (
    <App>
      <StatCards />
      <Rows className="mt-3" />
      <Moving className="absolute end-3 bottom-3 flex w-37.5 flex-col gap-1.25 rounded-lg border border-border bg-popover px-2.75 py-2.25 shadow-overlay">
        <span className="whitespace-nowrap font-medium text-[0.6875rem] text-foreground leading-none">
          Theme published
        </span>
        <Bar w="w-25" />
      </Moving>
    </App>
  );
}

/** The Settings sheet and what it holds. */
function SheetContent() {
  return (
    <>
      <span className="whitespace-nowrap font-semibold text-foreground text-xs leading-none">
        Settings
      </span>
      <Bar w="w-10" />
      <Field />
      <Bar w="w-13" />
      <Field />
      <Button className="w-14">Save</Button>
    </>
  );
}

const sheet =
  "absolute inset-y-0 flex w-33 flex-col gap-2 border-border bg-surface p-3 shadow-overlay";

/** The Settings sheet, from the right edge whatever the page's direction. */
function SheetInScene() {
  return (
    <App>
      <StatCards />
      <Rows className="mt-3" />
      <Scrim />
      <Moving className={join(sheet, "right-0 border-l")}>
        <SheetContent />
      </Moving>
    </App>
  );
}

/** The Settings sheet at the end edge, about to leave toward it. */
function SheetOutScene() {
  return (
    <App>
      <StatCards />
      <Rows className="mt-3" />
      <Scrim />
      <Moving className={join(sheet, "end-0 border-s")}>
        <SheetContent />
      </Moving>
    </App>
  );
}

/** The Projects drawer, from the start edge. */
function DrawerScene() {
  return (
    <App bare>
      <StatCards />
      <Rows className="mt-3" />
      <Scrim />
      <Moving className="absolute inset-y-0 start-0 flex w-30 flex-col gap-2.25 border-border border-e bg-surface p-3 shadow-overlay">
        <span className="whitespace-nowrap font-semibold text-foreground text-xs leading-none">
          Projects
        </span>
        {(
          [
            ["bg-chart-1", "w-15"],
            ["bg-chart-2", "w-12"],
            ["bg-chart-3", "w-16.5"],
            ["bg-chart-4", "w-13"],
          ] as const
        ).map(([colour, width]) => (
          <span key={colour} className="flex items-center gap-1.5">
            <span className={join("size-2 shrink-0 rounded-[2px]", colour)} />
            <Bar w={width} />
          </span>
        ))}
      </Moving>
    </App>
  );
}

/** The Rename / Duplicate / Delete menu under the "⋯" button. */
function MenuScene() {
  return (
    <App
      header={
        <span className="flex h-5 w-5.5 items-center justify-center rounded-sm border border-input text-muted-foreground text-xs leading-none">
          ⋯
        </span>
      }
    >
      <StatCards />
      <Moving className="absolute end-3 top-10 flex w-29.5 origin-top-right flex-col rounded-lg border border-border bg-popover p-1.25 text-[0.65625rem] text-foreground leading-none shadow-overlay rtl:origin-top-left">
        <span className="rounded-sm bg-muted px-1.75 py-1.25">Rename</span>
        <span className="px-1.75 py-1.25">Duplicate</span>
        <span className="px-1.75 py-1.25 text-danger-text">Delete</span>
      </Moving>
    </App>
  );
}

/** A "3" badge on the bell in the header. */
function BadgeScene() {
  return (
    <App
      header={
        <span className="relative flex">
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            focusable={false}
            className="size-5 fill-none stroke-muted-foreground"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
            <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
          </svg>
          <Moving className="absolute -end-1.5 -top-1.25 flex h-3.75 min-w-3.75 items-center justify-center rounded-full bg-danger px-1 font-semibold text-[0.59375rem] text-danger-foreground leading-none">
            3
          </Moving>
        </span>
      }
    >
      <div className="flex flex-col gap-1.75 px-3 pt-3.5">
        <Bar w="w-30" tone="title" />
        <Bar w="w-40" />
      </div>
      <Rows className="mt-3" />
    </App>
  );
}

/** A landing page's hero, its headline "Meet Kolam" sharpening into view. */
function HeadlineScene() {
  return (
    <App bare>
      <div className="flex flex-col items-start gap-2.25 px-4 py-5.5">
        <Moving className="whitespace-nowrap font-semibold text-[1.625rem] text-foreground leading-none tracking-tight">
          Meet Kolam
        </Moving>
        <Bar w="w-37.5" className="mt-1" />
        <Bar w="w-30" />
        <span className="mt-1.5 flex gap-2">
          <span className="h-4.5 w-13 rounded-sm bg-primary" />
          <span className="h-4.5 w-11 rounded-sm border border-input" />
        </span>
      </div>
    </App>
  );
}

/** The "Weekly visits" chart card, uncovered from the start edge. */
function ChartScene() {
  return (
    <App>
      <Moving
        as="div"
        className="m-3 flex flex-col gap-2 rounded-lg border border-border bg-surface px-3 py-2.5"
      >
        <span className="whitespace-nowrap font-medium text-[0.65625rem] text-muted-foreground leading-none">
          Weekly visits
        </span>
        <span className="flex h-16.5 items-end gap-1.25">
          {[35, 50, 42, 60, 55, 72, 66, 92].map((height, index) => (
            <span
              key={height}
              className={join("w-3 rounded-t-[2px]", index === 7 ? "bg-chart-3" : "bg-chart-3/35")}
              style={{ height: `${height}%` }}
            />
          ))}
        </span>
      </Moving>
    </App>
  );
}

/** The "Active users" card turning in on its top edge. */
function StatScene() {
  return (
    <App>
      <div className="flex items-start gap-2.5 px-3 py-3.5">
        <Moving className="flex w-30 shrink-0 origin-top flex-col gap-0.75 rounded-lg border border-border bg-surface px-3 py-2.5">
          <span className="whitespace-nowrap font-medium text-[0.65625rem] text-muted-foreground leading-none">
            Active users
          </span>
          <span className="mt-1 font-semibold text-[1.375rem] text-foreground leading-6 tracking-tight">
            2,418
          </span>
          <Bar w="w-15" className="mt-1 bg-chart-2/35" />
        </Moving>
        <span className="flex h-16.5 w-24 shrink-0 flex-col gap-2 rounded-lg border border-border p-2.5">
          <Bar w="w-10" />
          <Bar w="w-15" h="h-2.5" />
        </span>
      </div>
      <Rows />
    </App>
  );
}

/** A row of feature cards, "Themes" coming forward. */
function FeatureScene() {
  const card = "flex h-23 w-18.5 shrink-0 flex-col gap-1.75 rounded-lg border border-border p-2.25";
  const placeholder = (
    <span className={card}>
      <Bar w="w-5" h="h-5" className="rounded-sm" />
      <Bar w="w-11.5" />
      <Bar w="w-9" />
    </span>
  );
  return (
    <App bare>
      <div className="flex flex-col gap-3 px-3 py-3.5">
        <Bar w="w-22.5" tone="title" />
        <div className="flex items-start gap-2">
          {placeholder}
          <Moving className={join(card, "bg-surface shadow-overlay")}>
            <span className="size-5 rounded-sm bg-chart-5" />
            <span className="whitespace-nowrap font-semibold text-[0.6875rem] text-foreground leading-none">
              Themes
            </span>
            <Bar w="w-11.5" />
          </Moving>
          {placeholder}
        </div>
      </div>
    </App>
  );
}

/** Five rows of a list, one after another. */
function ListScene() {
  const rows = (
    [
      ["w-17.5", "w-27.5"],
      ["w-22.5", "w-20"],
      ["w-15", "w-25"],
      ["w-20", "w-22.5"],
      ["w-16", "w-27.5"],
    ] as const
  ).map(([title, line]) => (
    <Row key={title}>
      <span className="size-4.5 shrink-0 rounded-full bg-border" />
      <span className="flex flex-col gap-1.25">
        <Bar w={title} tone="title" h="h-1.5" />
        <Bar w={line} />
      </span>
    </Row>
  ));
  return (
    <App>
      {/* stagger-list plays on each row in turn, so the list itself is what moves. */}
      <Moving as="div" className="flex flex-col">
        {rows}
      </Moving>
    </App>
  );
}

/** An FAQ, its open answer growing to its height. */
function FaqScene() {
  const question = (text: string, open = false) => (
    <span className="flex items-center gap-2">
      <span
        className={join(
          "whitespace-nowrap font-medium text-[0.65625rem] leading-none",
          open ? "text-foreground" : "text-muted-foreground",
        )}
      >
        {text}
      </span>
      <span className="ms-auto font-medium text-muted-foreground text-xs leading-none">
        {open ? "−" : "+"}
      </span>
    </span>
  );
  return (
    <Window>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-col gap-1.75 px-3 pt-3.5 pb-2.5">
          <Bar w="w-22.5" tone="title" />
        </div>
        {["Can I use my own fonts?", "How do I add a theme?", "Does it work with RTL?"].map(
          (text, index) => (
            <div key={text} className="border-muted border-b px-3 py-2.5 first:border-t">
              {question(text, index === 1)}
              {index === 1 ? (
                <Moving as="div" className="flex flex-col gap-1.5 pt-2">
                  <Bar w="w-42.5" />
                  <Bar w="w-32.5" />
                </Moving>
              ) : null}
            </div>
          ),
        )}
      </div>
    </Window>
  );
}

/** A plan card turning from "Monthly $24" to "Yearly $240". */
function PlanScene() {
  const { preset, play } = useContext(PlayContext);
  const face = (period: string, price: string, back = false) => (
    <span
      className={join(
        "flex flex-col gap-1.25 rounded-overlay border border-border p-3",
        back ? "bg-chart-2/10" : "bg-surface",
      )}
    >
      <span className="whitespace-nowrap font-medium text-[0.65625rem] text-muted-foreground leading-none">
        {period}
      </span>
      <span className="mt-1 mb-1 font-semibold text-[1.375rem] text-foreground leading-6 tracking-tight">
        {price}
      </span>
      <Bar w="w-17.5" />
      <Bar w="w-14" />
    </span>
  );
  const front = face("Monthly", "$24");
  return (
    <App bare>
      <div className="flex items-start gap-2.5 px-3 py-3.5">
        {/* flip turns between two faces: the poster shows the front one alone. */}
        {play === 0 ? (
          <div data-moving="" className="grid w-33 shrink-0">
            {front}
          </div>
        ) : (
          <Motion key={play} preset={preset} data-moving="" className="w-33 shrink-0">
            {front}
            {face("Yearly", "$240", true)}
          </Motion>
        )}
        <span className="flex h-26 w-24 shrink-0 flex-col gap-2 rounded-overlay border border-border p-3">
          <Bar w="w-10" />
          <Bar w="w-12.5" h="h-3.5" />
          <Bar w="w-15" />
        </span>
      </div>
    </App>
  );
}

/** A sign-in form, its password field shaking with "Wrong password". */
function SignInScene() {
  return (
    <Window>
      <div className="flex flex-col gap-1.5 px-5 py-3.5">
        <span className="whitespace-nowrap font-semibold text-[0.8125rem] text-foreground leading-4">
          Sign in
        </span>
        <Bar w="w-8.5" />
        <Field className="w-45" />
        <Bar w="w-12.5" />
        <Moving className="flex flex-col gap-1.25">
          <span className="flex h-5 w-45 items-center rounded-sm border-[1.5px] border-danger ps-2 text-[0.6875rem] text-muted-foreground leading-none tracking-[2px]">
            ••••••
          </span>
          <span className="whitespace-nowrap font-medium text-[0.625rem] text-danger-text leading-none">
            Wrong password
          </span>
        </Moving>
        <Button className="mt-0.5 w-45">Sign in</Button>
      </div>
    </Window>
  );
}

/** A "New" chip in the header, pointing at what changed. */
function ChipScene() {
  return (
    <App
      bare
      header={
        <Moving className="flex h-5 items-center rounded-full bg-warning-subtle px-2 font-semibold text-[0.625rem] text-warning-text leading-none">
          New
        </Moving>
      }
    >
      <StatCards />
      <Rows className="mt-3" />
    </App>
  );
}

/** A table, the row that changed flashing at "$1,284". */
function TableScene() {
  const row = (title: string) => (
    <span key={title} className="flex items-center gap-2 border border-transparent px-3 py-2">
      <Bar w={title} tone="title" h="h-1.5" />
      <Bar w="w-8.5" className="ms-auto" />
    </span>
  );
  return (
    <App>
      <div className="flex flex-col pt-1">
        {row("w-17.5")}
        {row("w-22.5")}
        {/* The poster holds the flash's first frame; playing, it fades back to the row. */}
        <Moving
          className="mx-1.5 flex items-center gap-2 rounded-sm border px-1.5 py-2"
          poster="border-accent/40 bg-accent-subtle"
          playing="border-transparent"
        >
          <Bar w="w-15" tone="title" h="h-1.5" />
          <span className="ms-auto whitespace-nowrap font-semibold text-[0.65625rem] text-foreground leading-none">
            $1,284
          </span>
        </Moving>
        {row("w-20")}
        {row("w-18.5")}
      </div>
    </App>
  );
}

/** An avatar with a "Live" dot, its ring pulsing. */
function LiveScene() {
  return (
    <App>
      <div className="flex items-center gap-2.5 px-3 py-3.5">
        <span className="relative flex">
          <span className="size-8.5 rounded-full bg-border" />
          <Moving className="absolute -end-px -bottom-px size-2.75 rounded-full border-2 border-surface bg-accent" />
        </span>
        <span className="flex flex-col gap-1.25">
          <Bar w="w-17.5" tone="title" h="h-1.5" />
          <Bar w="w-12.5" />
        </span>
        <span className="ms-auto flex h-5 items-center rounded-full bg-accent-subtle px-2 font-semibold text-[0.625rem] text-accent-text leading-none">
          Live
        </span>
      </div>
      <div className="flex flex-col gap-2 px-3">
        <Bar w="w-42.5" />
        <Bar w="w-32.5" />
      </div>
      <Rows className="mt-4" />
    </App>
  );
}

/** Two skeleton cards while a page loads, a sheen passing over them. */
function SkeletonScene() {
  return (
    <App>
      <div className="flex items-start gap-2.5 p-3">
        {["first", "second"].map((card) => (
          <Moving
            key={card}
            className="flex w-25 shrink-0 flex-col gap-2 rounded-lg border border-muted p-2.5"
          >
            <span className="block h-11 rounded-xs bg-skeleton" />
            <Bar w="w-17.5" h="h-2" className="bg-skeleton" />
            <Bar w="w-12.5" h="h-2" className="bg-skeleton" />
          </Moving>
        ))}
      </div>
    </App>
  );
}

/** An empty state: the kolam line drawn over "No projects yet". */
function EmptyScene() {
  return (
    <App>
      <div className="flex flex-col items-center gap-1.75 pt-3.5">
        <Moving className="flex">
          <svg viewBox="0 0 32 32" aria-hidden="true" focusable={false} className="size-12">
            <path
              d="M16 3 Q29 3 29 16 Q29 29 16 29 Q3 29 3 16 Q3 3 16 3 M16 3 Q16 16 29 16 Q16 16 16 29 Q16 16 3 16 Q16 16 16 3"
              className="fill-none stroke-accent"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Moving>
        <span className="whitespace-nowrap font-semibold text-[0.71875rem] text-foreground leading-none">
          No projects yet
        </span>
        <Bar w="w-27.5" />
        <Button className="mt-1 w-17.5">New project</Button>
      </div>
    </App>
  );
}

/** Every built-in preset's scene. */
export const presetScenes: Readonly<Record<BuiltInMotionPreset, () => ReactNode>> = {
  fade: FadeScene,
  "fade-up": ToastScene,
  "slide-in-right": SheetInScene,
  "slide-in": DrawerScene,
  "scale-in": MenuScene,
  pop: BadgeScene,
  "blur-in": HeadlineScene,
  reveal: ChartScene,
  "flip-in": StatScene,
  "tilt-in": FeatureScene,
  "fade-out": ToastScene,
  "scale-out": MenuScene,
  "slide-out": SheetOutScene,
  "stagger-list": ListScene,
  collapse: FaqScene,
  flip: PlanScene,
  shake: SignInScene,
  wiggle: ChipScene,
  highlight: TableScene,
  "pulse-ring": LiveScene,
  shimmer: SkeletonScene,
  trace: EmptyScene,
};

/**
 * A preset's scene at its poster frame (`play` 0), or playing its preset. A preset without a
 * scene shows nothing.
 */
export function PresetScene({ preset, play }: { preset: string; play: number }) {
  const Scene = presetScenes[preset as BuiltInMotionPreset];
  if (!Scene) return null;
  return (
    <PlayContext value={{ preset: preset as MotionPreset, play }}>
      <Scene />
    </PlayContext>
  );
}
