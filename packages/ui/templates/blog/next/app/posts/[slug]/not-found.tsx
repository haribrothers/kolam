import { MissingPost } from "../../../../shared/missing-post";
import { BlogShell } from "../../../components/blog-shell";

export default function NotFound() {
  return (
    <BlogShell>
      <MissingPost />
    </BlogShell>
  );
}
