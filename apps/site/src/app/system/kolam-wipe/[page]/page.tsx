import { notFound } from "next/navigation";

const pages: Record<string, { title: string; lead: string }> = {
  projects: { title: "Projects", lead: "Every project you have started." },
  settings: { title: "Settings", lead: "Your name, your theme and your team." },
};

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(pages).map((page) => ({ page }));
}

/** One page of the made-up app. */
export default async function WipePage({ params }: { params: Promise<{ page: string }> }) {
  const shown = pages[(await params).page];
  if (!shown) notFound();
  return (
    <>
      <h1 className="font-semibold text-2xl text-foreground">{shown.title}</h1>
      <p className="text-muted-foreground">{shown.lead}</p>
    </>
  );
}
