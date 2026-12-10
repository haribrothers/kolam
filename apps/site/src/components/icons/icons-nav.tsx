import Link from "next/link";
import { chromeLink } from "@/components/site/styles";
import { avatarsPageUrl, iconsPageUrl, illustrationsPageUrl } from "@/lib/icon-pages";

const pages = [
  { label: "Icons", href: iconsPageUrl },
  { label: "Illustrations", href: illustrationsPageUrl },
  { label: "Avatars", href: avatarsPageUrl },
] as const;

/** Links between the icon browser, the illustrations gallery and the avatar generator. */
export function IconsNav({ current }: { current: (typeof pages)[number]["href"] }) {
  return (
    <nav aria-label="Icons and illustrations">
      <ul className="flex items-center gap-5 text-sm">
        {pages.map((page) => (
          <li key={page.href}>
            <Link
              href={page.href}
              aria-current={page.href === current ? "page" : undefined}
              className={chromeLink}
            >
              {page.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
