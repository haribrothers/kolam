"use client";

import { PageTransition, type PageTransitionStyle } from "@kolamui/motion/transition";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { house } from "@/lib/nav-content";

const pages = [
  { page: "rooms", title: "Rooms" },
  { page: "journal", title: "Journal" },
];

/** The site's header and its page, inside the transition, which follows the pathname. */
export function ChangeLayout({
  change,
  children,
}: {
  change: PageTransitionStyle;
  children: ReactNode;
}) {
  const pathname = usePathname();
  return (
    <PageTransition style={change} routeKey={pathname}>
      <div className="flex min-h-dvh flex-col bg-background">
        <header className="flex items-center justify-between gap-6 px-6 py-4">
          <span className="font-semibold text-foreground">{house.name}</span>
          <nav aria-label="House" className="flex gap-2">
            {pages.map(({ page, title }) => {
              const href = `/system/page-transition/${change}/${page}`;
              return (
                <Link
                  key={page}
                  href={href}
                  aria-current={pathname === href ? "page" : undefined}
                  className="flex min-h-11 items-center rounded-control px-3 text-muted-foreground outline-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
                >
                  {title}
                </Link>
              );
            })}
          </nav>
        </header>
        <main className="flex flex-1 flex-col">{children}</main>
      </div>
    </PageTransition>
  );
}
