import { HomePage } from "../../../shared/home-page";
import { BlogShell } from "../../components/blog-shell";
import { posts } from "../../components/posts";

export default function BlogHome() {
  return (
    <BlogShell>
      <HomePage posts={posts} />
    </BlogShell>
  );
}
