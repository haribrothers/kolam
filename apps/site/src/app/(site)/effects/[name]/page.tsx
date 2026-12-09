import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { componentPageMetadata } from "@/components/components-docs/component-page";
import { ComponentEffectDocPage } from "@/components/effects/component-effect-page";
import { EffectDocPage } from "@/components/effects/effect-page";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { componentEffectsId } from "@/lib/component-effects";
import {
  componentEffectPage,
  componentEffectPages,
  effectPage,
  effectPages,
} from "@/lib/components/catalog";
import { effectFamilyLabel } from "@/lib/effects-gallery";
import { showsMotionPages } from "@/lib/motion-pages";

interface EffectPageProps {
  params: Promise<{ name: string }>;
}

// Every published effect and component effect gets a page at build time, on staging and on
// production once phase 3 ships; any other name is a 404.
export const dynamicParams = false;

const shown = showsMotionPages(siteEnvironment, phaseContext);

export function generateStaticParams() {
  return shown
    ? [...effectPages(), ...componentEffectPages()].map((page) => ({ name: page.name }))
    : [];
}

function pageFor(name: string) {
  const page = shown ? effectPage(name) : undefined;
  const componentEffect = shown && !page ? componentEffectPage(name) : undefined;
  if (!page && !componentEffect) notFound();
  return { page, componentEffect };
}

export async function generateMetadata({ params }: EffectPageProps): Promise<Metadata> {
  const { page, componentEffect } = pageFor((await params).name);
  if (componentEffect) {
    return {
      title: componentEffect.title,
      description: componentEffect.summary,
      keywords: [
        componentEffect.title,
        ...componentEffect.keywords,
        effectFamilyLabel(componentEffectsId),
      ],
    };
  }
  if (!page) notFound();
  return componentPageMetadata(page, page.family ? effectFamilyLabel(page.family) : undefined);
}

/**
 * One effect's page: its playground, then install, reduced motion, props and accessibility. A
 * component effect's page has how it works and how to write one in place of props.
 */
export default async function EffectPage({ params }: EffectPageProps) {
  const { page, componentEffect } = pageFor((await params).name);
  if (componentEffect) return <ComponentEffectDocPage page={componentEffect} />;
  if (!page) notFound();
  return <EffectDocPage page={page} />;
}
