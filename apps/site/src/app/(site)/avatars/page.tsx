import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AvatarGenerator } from "@/components/icons/avatar-generator";
import { IconsNav } from "@/components/icons/icons-nav";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { avatarsPageUrl, showsIconPages } from "@/lib/icon-pages";

export const metadata: Metadata = {
  title: "Avatar generator",
  description:
    "Generated avatars for people without photos: kolam patterns, geometric shapes or initials, from a name or seed. Download them as SVG or PNG.",
};

/** The avatar generator: on staging, and on production once phase 3 ships. */
export default function AvatarsPage() {
  if (!showsIconPages(siteEnvironment, phaseContext)) notFound();
  return (
    <main className="mx-auto flex w-full max-w-page flex-col gap-6 px-4 py-10 lg:px-6 lg:py-14">
      <IconsNav current={avatarsPageUrl} />
      <AvatarGenerator />
    </main>
  );
}
