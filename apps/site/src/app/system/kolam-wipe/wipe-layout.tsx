"use client";

import { KolamWipe } from "@kolamui/motion/transition";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { proseLink } from "@/components/site/styles";

const pages = [
  { href: "/system/kolam-wipe/projects", title: "Projects" },
  { href: "/system/kolam-wipe/settings", title: "Settings" },
];

/** The app's menu and its page, inside the wipe, which follows the pathname. */
export function WipeLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <KolamWipe routeKey={pathname}>
      <div className="mx-auto flex min-h-dvh w-full max-w-4xl gap-10 bg-background px-6 py-10">
        <nav aria-label="App" className="flex w-32 shrink-0 flex-col gap-3">
          {pages.map((page) => (
            <Link
              key={page.href}
              href={page.href}
              aria-current={pathname === page.href ? "page" : undefined}
              className={`${proseLink} w-fit aria-[current=page]:font-semibold`}
            >
              {page.title}
            </Link>
          ))}
        </nav>
        <main className="flex min-w-0 flex-1 flex-col gap-4">{children}</main>
      </div>
    </KolamWipe>
  );
}
