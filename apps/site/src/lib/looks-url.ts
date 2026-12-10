/**
 * The looks showcase keeps its setup in the URL query, so a link opens the same screen. Each
 * setting has a query key, the values it takes and a default; the default is left out of the URL,
 * so the showcase with nothing changed is plain `/looks`.
 */

/** One setting the query records: its key and the values it takes, the default first. */
export interface QueryField<T extends string = string> {
  readonly key: string;
  readonly values: readonly T[];
}

export type QueryFields = Readonly<Record<string, QueryField>>;

/** The settings of a set of fields, each one of its field's values. */
export type QuerySettings<F extends QueryFields> = {
  -readonly [K in keyof F]: F[K]["values"][number];
};

/** Each field's default: its first value. */
export function queryDefaults<F extends QueryFields>(fields: F): QuerySettings<F> {
  return Object.fromEntries(
    Object.entries(fields).map(([name, field]) => [name, field.values[0]]),
  ) as QuerySettings<F>;
}

/**
 * The settings a query asks for. A missing value, or one the field doesn't take, falls back to
 * the field's default.
 */
export function readQuery<F extends QueryFields>(
  search: string | URLSearchParams,
  fields: F,
): QuerySettings<F> {
  const params = typeof search === "string" ? new URLSearchParams(search) : search;
  return Object.fromEntries(
    Object.entries(fields).map(([name, field]) => {
      const asked = params.get(field.key);
      return [name, asked !== null && field.values.includes(asked) ? asked : field.values[0]];
    }),
  ) as QuerySettings<F>;
}

/**
 * The query for some settings, with `?` when it has anything: only the settings that differ from
 * their default, in the fields' order. Query keys the fields don't own are kept, in front.
 */
export function writeQuery<F extends QueryFields>(
  settings: QuerySettings<F>,
  fields: F,
  current: string | URLSearchParams = "",
): string {
  const params = new URLSearchParams(current);
  for (const field of Object.values(fields)) params.delete(field.key);
  for (const [name, field] of Object.entries(fields)) {
    const value = settings[name as keyof F] as string;
    if (value !== field.values[0]) params.set(field.key, value);
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}
