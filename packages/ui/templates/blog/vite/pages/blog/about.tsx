import { ComingSoonPage } from "../../../shared/coming-soon-page";
import { BlogShell } from "../../components/blog-shell";

export default function BlogAbout() {
  return (
    <BlogShell title="About">
      <ComingSoonPage title="About" path="/about" />
    </BlogShell>
  );
}
