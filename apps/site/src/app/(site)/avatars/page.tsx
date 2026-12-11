import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AvatarGenerator } from "@/components/icons/avatar-generator";
import { SitePage } from "@/components/site-pages/site-page";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { avatarsPageUrl, showsIconPages } from "@/lib/icon-pages";

const description =
  "Generated avatars for people without photos: kolam patterns, geometric shapes or initials, from a name or seed. Download them as SVG or PNG.";

export const metadata: Metadata = { title: "Avatar generator", description };

/** The avatar generator: on staging, and on production once phase 3 ships. */
export default function AvatarsPage() {
  if (!showsIconPages(siteEnvironment, phaseContext)) notFound();
  return (
    <SitePage title="Avatar generator" lead={description} current={avatarsPageUrl}>
      <AvatarGenerator />
    </SitePage>
  );
}
