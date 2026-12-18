import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { componentPageMetadata } from "@/components/components-docs/component-page";
import { ExpandedPage } from "@/components/playground-frame/expanded";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { componentEffectsId } from "@/lib/component-effects";
import { componentEffectPage, componentEffectPages, effectPages } from "@/lib/components/catalog";
import { expandedMetadata } from "@/lib/expanded-page";
import {
  type LibraryPageId,
  libraryFamilyLabel,
  libraryItemUrl,
  libraryPageOf,
} from "@/lib/motion-library";
import { showsMotionPages } from "@/lib/motion-pages";
import { ComponentEffectDocPage, ComponentEffectPagePlayground } from "./component-effect-page";
import { EffectDocPage, EffectPagePlayground } from "./effect-page";

export interface LibraryItemPageProps {
  params: Promise<{ name: string }>;
}

/**
 * The item pages of one library page (`/effects/<name>`, `/backgrounds/<name>` or
 * `/interactions/<name>`): every published item gets one at build time, on staging and on
 * production once phase 3 ships; any other name is a 404. Component effects live under
 * Interactions, with how they work and how to write one in place of props.
 */
export function libraryItemRoute(section: LibraryPageId) {
  const { pageFor, generateStaticParams } = itemsOf(section);
  return {
    generateStaticParams,
    async generateMetadata({ params }: LibraryItemPageProps): Promise<Metadata> {
      const { page, componentEffect } = pageFor((await params).name);
      if (componentEffect) {
        return {
          title: componentEffect.title,
          description: componentEffect.summary,
          keywords: [componentEffect.title, ...componentEffect.keywords, "Component effects"],
        };
      }
      if (!page) notFound();
      return componentPageMetadata(page, libraryFamilyLabel(page));
    },
    async Page({ params }: LibraryItemPageProps) {
      const { page, componentEffect } = pageFor((await params).name);
      if (componentEffect) return <ComponentEffectDocPage page={componentEffect} />;
      if (!page) notFound();
      return <EffectDocPage page={page} />;
    },
  };
}

/**
 * The expanded playgrounds of one library page (`/effects/<name>/playground` and so on): one for
 * each item page `libraryItemRoute` makes, and a 404 for any other name.
 */
export function libraryPlaygroundRoute(section: LibraryPageId) {
  const { pageFor, generateStaticParams } = itemsOf(section);
  return {
    generateStaticParams,
    async generateMetadata({ params }: LibraryItemPageProps): Promise<Metadata> {
      const { page, componentEffect } = pageFor((await params).name);
      const item = componentEffect ?? page;
      if (!item) notFound();
      return expandedMetadata(
        item.title,
        item.summary,
        libraryItemUrl(item.name, page ? page.family : componentEffectsId),
      );
    },
    async Page({ params }: LibraryItemPageProps) {
      const { page, componentEffect } = pageFor((await params).name);
      return (
        <ExpandedPage>
          {componentEffect ? <ComponentEffectPagePlayground page={componentEffect} /> : null}
          {page ? <EffectPagePlayground page={page} /> : null}
        </ExpandedPage>
      );
    },
  };
}

/** The published items of one library page. */
function itemsOf(section: LibraryPageId) {
  const shown = showsMotionPages(siteEnvironment, phaseContext);
  const componentEffects = libraryPageOf(componentEffectsId).id === section;
  const items = effectPages().filter((page) => libraryPageOf(page.family).id === section);

  function pageFor(name: string) {
    const page = shown ? items.find((item) => item.name === name) : undefined;
    const componentEffect =
      shown && !page && componentEffects ? componentEffectPage(name) : undefined;
    if (!page && !componentEffect) notFound();
    return { page, componentEffect };
  }

  return {
    pageFor,
    generateStaticParams: () =>
      shown
        ? [...items, ...(componentEffects ? componentEffectPages() : [])].map((page) => ({
            name: page.name,
          }))
        : [],
  };
}
