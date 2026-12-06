import { repositoryUrl } from "./site-nav.ts";

/** Where a docs page's MDX file is on GitHub, from its path inside content/docs. */
export function editUrl(contentPath: string): string {
  return `${repositoryUrl}/blob/main/apps/site/content/docs/${contentPath}`;
}
