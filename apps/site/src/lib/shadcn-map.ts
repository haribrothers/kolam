export interface MappingRow {
  from: string;
  to: string;
}

/**
 * The rows of the migration page's tables, from the map `kolam migrate from-shadcn` uses: every
 * CSS variable it renames or keeps, and every component it matches to a Kolam item.
 */
export function shadcnTables(map: unknown): { variables: MappingRow[]; components: MappingRow[] } {
  const data = map as {
    variables?: Record<string, string>;
    components?: Record<string, { kolam?: string | null }>;
  };
  if (!data.variables || !data.components) {
    throw new Error("kolamui/migrate/shadcn-map.json has no variables or components.");
  }
  return {
    variables: Object.entries(data.variables).map(([from, to]) => ({ from, to })),
    components: Object.entries(data.components)
      .filter(([, entry]) => typeof entry.kolam === "string")
      .map(([from, entry]) => ({ from, to: entry.kolam as string })),
  };
}
