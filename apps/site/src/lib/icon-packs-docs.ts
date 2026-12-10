import { type IconPackId, iconPackInfo, iconPacks } from "@kolamui/icons/data";

/** A pack's card title: the default says so. */
export const packChoiceLabel = (id: IconPackId) =>
  id === "lucide" ? "Lucide (default)" : iconPackInfo(id).label;

/** The command that switches a project to a pack; your own SVGs come in with add-pack. */
export const packCommand = (id: IconPackId) =>
  id === "custom"
    ? "npx kolamui icons add-pack ./brand-icons --name brand"
    : `npx kolamui icons use ${id}`;

/** What the command writes to kolam.json. */
export const packJsonLine = (id: IconPackId) =>
  id === "custom"
    ? '# kolam.json → "iconLibrary": "custom", "customIconPack": { "name": "brand", … }'
    : `# kolam.json → "iconLibrary": "${id}"`;

/** The chooser as Markdown: every pack with its description and command. */
export function iconPacksMarkdown(): string {
  return iconPacks
    .map(
      (pack) =>
        `- **${packChoiceLabel(pack.id)}**: ${pack.description} \`${packCommand(pack.id)}\``,
    )
    .join("\n");
}
