import type { Metadata } from "next";
import { ComingSoonPage } from "../../../shared/coming-soon-page";
import { author } from "../../../shared/site";
import { BlogShell } from "../../components/blog-shell";

export const metadata: Metadata = { title: `About · ${author.name}` };

export default function Page() {
  return (
    <BlogShell>
      <ComingSoonPage title="About" path="/about" />
    </BlogShell>
  );
}
