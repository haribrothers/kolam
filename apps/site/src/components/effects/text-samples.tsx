"use client";

import { ColourFlowText } from "@internal/ui/components/colour-flow-text";
import { FlapBoard } from "@internal/ui/components/flap-board";
import { FocusText } from "@internal/ui/components/focus-text";
import { Icon } from "@internal/ui/components/icon";
import { KolamUnderline } from "@internal/ui/components/kolam-underline";
import { LayeredText } from "@internal/ui/components/layered-text";
import { ScrollTextReveal } from "@internal/ui/components/scroll-text-reveal";
import { SplitReveal } from "@internal/ui/components/split-reveal";
import { TextAlongPath } from "@internal/ui/components/text-along-path";
import { TextDecode } from "@internal/ui/components/text-decode";
import { TextDrop } from "@internal/ui/components/text-drop";
import { TextRing } from "@internal/ui/components/text-ring";
import { TextTrace } from "@internal/ui/components/text-trace";
import { VariableText } from "@internal/ui/components/variable-text";
import { WordCycle } from "@internal/ui/components/word-cycle";
import type { ComponentProps, ReactNode } from "react";
import { boardWords, colourFlowImage, cycleWords, readingSample } from "@/lib/effect-samples";
import type { ControlValues } from "@/lib/live-playground/controls";

type Sample = (values: ControlValues) => ReactNode;

// The registry build checked every control against its prop, so its values have the prop's type.
const props = <T extends (props: never) => unknown>(values: ControlValues) =>
  values as unknown as Parameters<T>[0];

const headline =
  "max-w-full text-center font-semibold text-4xl text-foreground tracking-tight sm:text-5xl";

/** Tamil letters land on Tamil words, so the preset shows what it is for. */
const decoded = (values: ControlValues): ComponentProps<typeof TextDecode> => {
  const all = props<typeof TextDecode>(values);
  const tamil = values.glyphs === "tamil" && values.text === "Theme published";
  return tamil ? { ...all, text: "கோலம் தயார்", lang: "ta" } : all;
};

/** The text effects as their playgrounds show them, with the control values applied. */
export const textSamples: Readonly<Record<string, Sample>> = {
  "split-reveal": (values) => (
    <SplitReveal {...props<typeof SplitReveal>(values)} className={`m-0 max-w-xl ${headline}`} />
  ),
  "scroll-text-reveal": (values) => (
    // Room above and below, so the paragraph can be scrolled in and out of the stage.
    <div className="flex max-w-md flex-col items-center py-72">
      <ScrollTextReveal
        {...props<typeof ScrollTextReveal>(values)}
        className="m-0 font-medium text-2xl leading-relaxed"
      >
        {readingSample}
      </ScrollTextReveal>
    </div>
  ),
  "focus-text": (values) => (
    <FocusText {...props<typeof FocusText>(values)} className={`max-w-xl ${headline}`} />
  ),
  "text-decode": (values) => <TextDecode {...decoded(values)} className={`max-w-xl ${headline}`} />,
  "word-cycle": (values) => (
    <p className={`m-0 ${headline}`}>
      Make releases{" "}
      <WordCycle
        {...props<typeof WordCycle>(values)}
        words={cycleWords}
        className="text-accent-text"
      />
    </p>
  ),
  "flap-board": (values) => (
    <FlapBoard
      {...props<typeof FlapBoard>(values)}
      words={boardWords}
      className="font-semibold text-2xl text-foreground sm:text-3xl"
    />
  ),
  "colour-flow-text": (values) => (
    <ColourFlowText
      {...props<typeof ColourFlowText>(values)}
      src={colourFlowImage}
      className="m-0 text-center font-bold text-5xl tracking-tight sm:text-7xl"
    />
  ),
  "text-trace": (values) => (
    <TextTrace
      {...props<typeof TextTrace>(values)}
      className="m-0 max-w-full text-center font-bold text-5xl text-foreground tracking-tight sm:text-6xl"
    />
  ),
  "kolam-underline": ({ children, ...values }) => (
    <p className={`m-0 ${headline}`}>
      Make every page{" "}
      <KolamUnderline {...props<typeof KolamUnderline>(values)}>{String(children)}</KolamUnderline>
    </p>
  ),
  "text-ring": (values) => (
    <TextRing
      {...props<typeof TextRing>(values)}
      className="font-medium text-foreground text-lg sm:text-xl"
    >
      <Icon name="check" className="size-10 text-accent-text" />
    </TextRing>
  ),
  "text-along-path": (values) => (
    <TextAlongPath
      {...props<typeof TextAlongPath>(values)}
      className="max-w-80 font-medium text-foreground sm:max-w-96 sm:text-lg"
    />
  ),
  "layered-text": (values) => (
    <LayeredText
      {...props<typeof LayeredText>(values)}
      className="font-bold text-7xl text-foreground tracking-tight sm:text-9xl"
    />
  ),
  "variable-text": (values) => (
    // The follow option needs somewhere to scroll.
    <div
      className={`flex w-full max-w-2xl flex-col items-center ${values.follow === "scroll" ? "py-72" : ""}`}
    >
      <VariableText
        {...props<typeof VariableText>(values)}
        className="m-0 max-w-full text-center text-5xl text-foreground tracking-tight sm:text-7xl"
      />
    </div>
  ),
  "text-drop": (values) => (
    <TextDrop
      {...props<typeof TextDrop>(values)}
      className="max-w-xl items-center font-bold text-5xl text-foreground tracking-tight sm:text-6xl"
    />
  ),
};
