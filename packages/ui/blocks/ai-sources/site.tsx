// The site helpers, shared by this block's files. The inline citation has the same, so either
// block installs on its own.
export interface Source {
  id: string;
  title: string;
  url: string;
  /** A line quoted from the source. */
  excerpt?: string;
}

/** The URL when it is an http or https link, otherwise null: nothing else becomes a link. */
export function webUrl(url: string): URL | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed : null;
  } catch {
    return null;
  }
}

/** "acme.dev/pricing": the host without "www." and the first part of the path. */
export function domainOf(url: string): string {
  const parsed = webUrl(url);
  if (!parsed) return url.replace(/^[a-z][a-z0-9+.-]*:(\/\/)?/i, "").split(/[/?#]/)[0] ?? url;
  const host = parsed.hostname.replace(/^www\./, "");
  const first = parsed.pathname.split("/").find(Boolean);
  return first ? `${host}/${first}` : host;
}

/** The tile that stands for a site: its first letter, in capitals. */
export function SiteTile({ url, size = "md" }: { url: string; size?: "sm" | "md" }) {
  const letter = domainOf(url).charAt(0).toUpperCase() || "?";
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-badge border border-border bg-surface font-medium font-mono text-muted-foreground ${size === "sm" ? "size-5 text-[0.625rem]" : "size-6 text-xs"}`}
    >
      {letter}
    </span>
  );
}
