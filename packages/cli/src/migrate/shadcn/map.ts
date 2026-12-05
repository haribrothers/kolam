import table from "../../../migrate/shadcn-map.json" with { type: "json" };

/** One shadcn/ui component in the mapping table. */
export interface MappedComponent {
  /** The Kolam item that replaces it, or null when Kolam has none yet. */
  kolam: string | null;
  /** shadcn export name → Kolam export name, where they differ. */
  exports?: Record<string, string>;
  /** How the props differ, when the Kolam item's props don't line up. */
  props?: string;
  /** npm packages only this component needs, listed for removal once nothing imports them. */
  packages?: string[];
  /** npm packages whose named imports move to the Kolam item (`toast` from sonner). */
  packageImports?: string[];
  /** Hashes of every published version of the file (see `componentHash`). */
  hashes?: string[];
  /** Line hashes of the newest published version, space-separated. */
  lines?: string;
  /** shadcn exports the Kolam item doesn't have. */
  missing?: string[];
}

export interface ShadcnMap {
  version: number;
  components: Record<string, MappedComponent>;
  /** shadcn CSS variable → Kolam token. */
  variables: Record<string, string>;
}

/** The mapping table bundled with the CLI; the CLI never fetches anything from shadcn/ui. */
export const shadcnMap: ShadcnMap = table as ShadcnMap;

/** True when the Kolam item's props or parts don't line up with the shadcn component's. */
export function propsDiffer(entry: MappedComponent): boolean {
  return Boolean(entry.props) || (entry.missing?.length ?? 0) > 0;
}
