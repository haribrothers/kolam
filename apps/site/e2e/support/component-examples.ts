/**
 * The extra examples of the most used components, in the order their pages list them. Each is
 * `packages/ui/src/<name>/<name>.<slug>.demo.tsx`, shown at `/preview/<name>?example=<slug>`.
 */
export const componentExamples: { name: string; slugs: string[] }[] = [
  { name: "button", slugs: ["with-icons", "loading-on-submit", "icon-toolbar", "as-a-link"] },
  { name: "input", slugs: ["with-adornments", "validation-on-blur", "read-only-and-disabled"] },
  {
    name: "field",
    slugs: ["floating-label", "sign-up-form", "character-count", "horizontal-settings"],
  },
  { name: "textarea", slugs: ["auto-grow-reply", "character-limit", "feedback-form"] },
  { name: "select", slugs: ["grouped-options", "in-a-form", "controlled"] },
  { name: "checkbox", slugs: ["select-all", "with-descriptions", "card-options"] },
  {
    name: "switch",
    slugs: ["notification-preferences", "dependent-settings", "compact-toolbar"],
  },
  { name: "radio-group", slugs: ["with-descriptions", "option-cards", "in-a-form"] },
  { name: "alert-dialog", slugs: ["discard-changes", "async-action", "confirm-publish"] },
  { name: "sheet", slugs: ["edit-form", "navigation", "filters"] },
  { name: "dropdown-menu", slugs: ["account-menu", "view-options", "row-actions"] },
  { name: "popover", slugs: ["with-a-form", "field-help"] },
  { name: "tooltip", slugs: ["toolbar-shortcuts", "disabled-button"] },
  { name: "toast", slugs: ["undo-action", "async-save", "error-with-retry"] },
  { name: "tabs", slugs: ["settings-sections", "pill-with-counts", "vertical"] },
  { name: "table", slugs: ["status-and-actions", "sortable-columns", "empty-state"] },
  { name: "card", slugs: ["stat-cards", "with-a-form", "list-with-actions", "linked-cards"] },
  { name: "badge", slugs: ["status-in-a-list", "notification-counts", "removable-filters"] },
  { name: "avatar", slugs: ["member-list", "group-with-overflow", "teams-and-people"] },
  { name: "combobox", slugs: ["controlled", "create-new-labels", "custom-filter"] },
];

/** "with-a-form" → "With a form", as the page's list of examples shows it. */
export function exampleTitle(slug: string): string {
  const words = slug.replaceAll("-", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
