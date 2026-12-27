import type { Metadata } from "next";
import { HomePage } from "../../shared/home-page";
import { author } from "../../shared/site";
import { BlogShell } from "../components/blog-shell";
import { readPostInfos } from "../components/read-posts";

export const metadata: Metadata = { title: author.name, description: author.bio };

export default async function Page() {
  return (
    <BlogShell>
      <HomePage posts={await readPostInfos()} />
    </BlogShell>
  );
}
