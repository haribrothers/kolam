/**
 * The props an example lets the docs preview tune: its demo file exports `controls`, written as
 * the motion pages' controls are, and a `caption`, the root element the preview writes the
 * changed props into. The demo takes each control's value as the prop of the same name.
 *
 * A default example that exports no `controls` gets them from its component's typed props
 * instead. It takes them as one parameter, `preview`, and spreads it last on its root component,
 * such as `<Button {...preview}>`, so a changed prop wins over what the example writes; the
 * code the docs show leaves both out.
 *
 * Once the reader changes a prop, a default example that shows several instances swaps to one:
 * its component's playground, `<name>.playground.tsx`, which exports `<Name>Playground` and the
 * `defaults` it starts from (the example's own text, numbers and choices). The docs never show
 * its code.
 */

/** The text, numbers and choices a playground starts from, by prop. */
export type PlaygroundDefaults = Readonly<Record<string, string | number>>;

interface Shared {
  /** The prop the demo takes, and the prop the caption writes. */
  readonly prop: string;
  readonly label: string;
}

export type DemoControl = Shared &
  (
    | {
        readonly control: "select";
        readonly default: string | number;
        readonly options: readonly { readonly value: string | number; readonly label: string }[];
        /** A row of options however many there are, or a select; by default a row up to three. */
        readonly appearance?: "segmented" | "select";
        /**
         * Each option names an icon from the preview's short list, such as `plus`: the preview
         * passes the icon itself, and the caption writes it as an element, `<PlusIcon />`.
         */
        readonly icon?: boolean;
      }
    | {
        readonly control: "toggle";
        readonly default: boolean;
        /** How the caption writes the prop while it is on, such as `description="…"`. */
        readonly written?: string;
      }
    | {
        readonly control: "slider";
        readonly default: number;
        readonly min: number;
        readonly max: number;
        readonly step: number;
        readonly unit?: string;
      }
    | { readonly control: "text"; readonly default: string; readonly max?: number }
    | {
        /** A number field, kept between `min` and `max` and on whole steps of `step`. */
        readonly control: "number";
        readonly default: number;
        readonly min: number;
        readonly max: number;
        readonly step: number;
      }
  );

export interface ExampleControls {
  readonly controls: readonly DemoControl[];
  /** The example's root element with its fixed props, such as `<Field label="Email">`. */
  readonly caption: string;
}
