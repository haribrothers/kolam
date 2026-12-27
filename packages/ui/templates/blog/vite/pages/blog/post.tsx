import { useParams } from "react-router";
import { MissingPost } from "../../../shared/missing-post";
import { nextPost } from "../../../shared/post";
import { PostPage } from "../../../shared/post-page";
import { BlogShell } from "../../components/blog-shell";
import { posts } from "../../components/posts";

export default function BlogPost() {
  const { slug = "" } = useParams();
  const post = posts.find((entry) => entry.slug === slug);
  if (!post) {
    return (
      <BlogShell title="Not found">
        <MissingPost />
      </BlogShell>
    );
  }
  const { Content } = post;
  return (
    <BlogShell title={post.title} description={post.summary}>
      <PostPage post={post} next={nextPost(posts, slug)}>
        <Content />
      </PostPage>
    </BlogShell>
  );
}
