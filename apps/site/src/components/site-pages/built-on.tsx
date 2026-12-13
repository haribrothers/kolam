import { addCommand, type BuiltOnLibrary } from "@internal/registry-build/libraries";
import { Fragment, type ReactNode } from "react";
import { proseLink } from "@/components/site/styles";

/** "A", "A and B", "A, B and C", with any nodes. */
function joined(parts: readonly ReactNode[], keys: readonly string[]): ReactNode {
  return parts.map((part, index) => (
    <Fragment key={keys[index]}>
      {index === 0 ? null : index === parts.length - 1 ? " and " : ", "}
      {part}
    </Fragment>
  ));
}

/**
 * A library's name, linking to its own site in a new tab. Its accessible name says so, while the
 * text stays the bare name, so the line reads the same as its Markdown.
 */
function LibraryLink({ library }: { library: BuiltOnLibrary }) {
  return (
    <a
      href={library.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${library.name} (opens in a new tab)`}
      className={proseLink}
    >
      {library.name}
    </a>
  );
}

/**
 * "Built on TanStack Table 8 (MIT) and TanStack Virtual 3 (MIT). npx kolamui add installs them
 * too: @tanstack/react-table, @tanstack/react-virtual.", naming the command shown above it. Each name links to the library's site. Nothing
 * for an item with no third-party library.
 */
export function BuiltOnLine({
  libraries,
  className,
}: {
  libraries: readonly BuiltOnLibrary[];
  className?: string;
}) {
  if (libraries.length === 0) return null;
  const packages = libraries.flatMap((library) => library.packages);
  const names = libraries.map((library) => library.name);
  return (
    <p data-slot="built-on" className={className ?? "text-muted-foreground text-sm"}>
      Built on{" "}
      {joined(
        libraries.map((library) => (
          <Fragment key={library.name}>
            <LibraryLink library={library} /> {library.version} ({library.licence})
          </Fragment>
        )),
        names,
      )}
      . <code className="font-mono text-[0.875em] text-foreground">{addCommand}</code> installs{" "}
      {packages.length === 1 ? "it" : "them"} too:{" "}
      {packages.map((name, index) => (
        <Fragment key={name}>
          {index > 0 ? ", " : null}
          <code className="font-mono text-[0.875em] text-foreground">{name}</code>
        </Fragment>
      ))}
      .
    </p>
  );
}

/**
 * "Built on TanStack Table and TanStack Virtual", each name linking to the library's site: the
 * short form on an example card. Nothing for an example with no third-party library.
 */
export function BuiltOnNote({
  libraries,
  className,
}: {
  libraries: readonly BuiltOnLibrary[];
  className?: string;
}) {
  if (libraries.length === 0) return null;
  return (
    <p data-slot="built-on" className={`text-muted-foreground text-xs ${className ?? ""}`}>
      Built on{" "}
      {joined(
        libraries.map((library) => <LibraryLink key={library.name} library={library} />),
        libraries.map((library) => library.name),
      )}
    </p>
  );
}
