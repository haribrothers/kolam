import { LandingPage } from "../../../shared/landing-page";
import { pageMeta } from "../../../shared/page-meta";

export default function LandingHome() {
  return (
    <>
      <title>{pageMeta.title}</title>
      <meta name="description" content={pageMeta.description} />
      <LandingPage />
    </>
  );
}
