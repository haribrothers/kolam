import { HomePage } from "@/components/home/home-page";
import { phaseContext } from "@/lib/build";

// Inlined when the site is built, from the registry index written just before the build.
const componentCount = Number(process.env.KOLAM_COMPONENT_COUNT) || null;

export default function Home() {
  return <HomePage context={phaseContext} componentCount={componentCount} />;
}
