import { ComingSoonPage } from "../../../shared/coming-soon-page";
import { BlogShell } from "../../components/blog-shell";

export default function BlogWork() {
  return (
    <BlogShell title="Work">
      <ComingSoonPage title="Work" path="/work" />
    </BlogShell>
  );
}
