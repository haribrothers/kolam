import { ComingSoonPage } from "../../../shared/coming-soon-page";
import { BlogShell } from "../../components/blog-shell";

export default function BlogTalks() {
  return (
    <BlogShell title="Talks">
      <ComingSoonPage title="Talks" path="/talks" />
    </BlogShell>
  );
}
