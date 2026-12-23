import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { nextPost } from "../../../../shared/post";
import { PostPage } from "../../../../shared/post-page";
import { author } from "../../../../shared/site";
import { BlogShell } from "../../../components/blog-shell";
import { readPostInfos, readPosts } from "../../../components/read-posts";

interface Props {
  params: Promise<{ slug: string }>;
}

export const generateStaticParams = async () =>
  (await readPostInfos()).map(({ slug }) => ({ slug }));

// Every post is known when the site is built, so any other address is not found.
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = (await readPostInfos()).find((entry) => entry.slug === slug);
  return post ? { title: `${post.title} · ${author.name}`, description: post.summary } : {};
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const post = (await readPosts()).find((entry) => entry.slug === slug);
  if (!post) notFound();
  const { Content, ...info } = post;
  return (
    <BlogShell>
      <PostPage post={info} next={nextPost(await readPostInfos(), slug)}>
        <Content />
      </PostPage>
    </BlogShell>
  );
}
