/** A place to look for an item named in another item's `uses`. */
export type UseCandidate =
  | { readonly from: "kolam"; readonly name: string }
  | { readonly from: "scope"; readonly scope: string; readonly name: string }
  | { readonly from: "same"; readonly name: string };

/**
 * Where an item named in `uses` comes from, in the order to try. `@scope/name` comes only from that
 * scope's registry (never Kolam Cloud). A bare name is Kolam's item; when Kolam has no item of that
 * name, an item from a scoped registry or a GitHub repository falls back to its own registry. So a
 * name that exists in both resolves to the scoped one only when written as `@scope/name`. Items
 * fetched by URL resolve bare names to Kolam only.
 */
export function useCandidates(use: string, parentRegistry: string): UseCandidate[] {
  const scoped = /^(@[a-z0-9]+(?:-[a-z0-9]+)*)\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(use);
  if (scoped) return [{ from: "scope", scope: scoped[1] as string, name: scoped[2] as string }];
  const kolam: UseCandidate = { from: "kolam", name: use };
  if (parentRegistry.startsWith("@") || parentRegistry.startsWith("github:")) {
    return [kolam, { from: "same", name: use }];
  }
  return [kolam];
}
