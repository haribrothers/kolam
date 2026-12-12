/**
 * The props an example lets the docs preview tune: its demo file exports `controls`, written as
 * the motion pages' controls are, and a `caption`, the root element the preview writes the
 * changed props into. The demo takes each control's value as the prop of the same name.
 *
 * A default example that exports no `controls` gets them from its component's typed props
 * instead. It takes them as one parameter, `preview`, and spreads it last on its root component,
 * such as `<Button {...preview}>`, so a changed prop wins over what the example writes; the
 * code the docs show leaves both out.
 */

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
  );

export interface ExampleControls {
  readonly controls: readonly DemoControl[];
  /** The example's root element with its fixed props, such as `<Field label="Email">`. */
  readonly caption: string;
}
