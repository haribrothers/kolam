import { tokens } from "@kolamui/tokens";
import type { ComponentEffectCard } from "../component-effects.ts";
import {
  type GalleryEffect,
  galleryEffects,
  galleryEffectsOn,
  releasedEffects,
} from "../effects-gallery.ts";
import type { ElsewhereEntry, PresetEntry } from "../library-search.ts";
import { type ComponentMomentRow, componentMomentRows } from "../motion-docs.ts";
import { type LibraryPageId, libraryPageOf } from "../motion-library.ts";
import { presetHref } from "../preset-page.ts";
import { builtPresetPages } from "../preset-pages.ts";
import { componentEffectGalleryCards, componentPages, effectPages } from "./catalog.ts";

export interface LibraryGallery {
  page: LibraryPageId;
  effects: readonly GalleryEffect[];
  /** The other two pages' items, for "Also 1 on Interactions". */
  elsewhere: readonly ElsewhereEntry[];
  presets: readonly PresetEntry[];
  componentEffects: readonly ComponentEffectCard[];
  moments: readonly ComponentMomentRow[];
}

/**
 * What the Effects, Backgrounds or Interactions page shows: its cards, and what its search box
 * finds on the other two pages and among the presets. Component effects and the component moments
 * are on Interactions.
 */
export function libraryGallery(page: LibraryPageId): LibraryGallery {
  const pages = effectPages();
  const effectCards = componentEffectGalleryCards();
  const others: ElsewhereEntry[] = [
    ...releasedEffects(galleryEffects, pages).map((effect) => ({
      name: effect.name,
      title: effect.title,
      description: effect.description,
      keywords: effect.keywords ?? [],
      page: libraryPageOf(effect.family).id,
    })),
    ...effectCards
      .filter((card) => !card.soon)
      .map(({ name, title, description }) => ({
        name,
        title,
        description,
        page: "interactions" as const,
      })),
  ];
  return {
    page,
    effects: releasedEffects(galleryEffectsOn(page), pages),
    elsewhere: others.filter((entry) => entry.page !== page),
    presets: builtPresetPages().map(
      ({ name, lead }): PresetEntry => ({
        name,
        title: name,
        description: lead,
        href: presetHref(name),
      }),
    ),
    componentEffects: page === "interactions" ? effectCards : [],
    moments: page === "interactions" ? componentMomentRows(tokens, componentPages()) : [],
  };
}
