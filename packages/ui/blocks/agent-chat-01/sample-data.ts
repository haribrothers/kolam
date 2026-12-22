// Sample content for a fictional product. Replace it with your own, or pass your own as props.
import type { ChatMessage } from "../ai-message/chat-types";
import type { Suggestion } from "../ai-suggestion/ai-suggestion";

/** When a chat was last used: the heading it is listed under. */
export type ChatPeriod = "today" | "previous-7-days" | "older";

export interface ChatSummary {
  id: string;
  title: string;
  period: ChatPeriod;
  /** The chat's own address, when it has one. */
  href?: string;
}

/** Something the assistant sees with the next message, such as a file. */
export interface ContextItem {
  id: string;
  /** The file's name or path, such as "api/customers.ts". */
  name: string;
  /** Its type and size, such as "TypeScript · 3 KB". */
  detail?: string;
  kind?: "file" | "image";
  /** The file itself, when it was attached or pasted here. */
  file?: File;
  /** Why it can't be used, in a few words. Items with an error aren't sent. */
  error?: string;
}

/** Something the assistant may use, switched on and off in the prompt. */
export interface AgentTool {
  id: string;
  label: string;
}

/** What the template shows for each prop it doesn't get. */
export const agentChatSample = {
  appName: "Acme Assistant",
  chatId: "customers-page",
  chats: [
    { id: "customers-page", title: "Build a customers page", period: "today" },
    { id: "dark-contrast", title: "Fix dark mode contrast", period: "today" },
    { id: "turmeric", title: "Turmeric theme ideas", period: "previous-7-days" },
    { id: "dialog", title: "Migrate dialog to Base UI", period: "previous-7-days" },
    { id: "pricing", title: "Pricing page copy", period: "older" },
    { id: "onboarding", title: "Onboarding checklist", period: "older" },
  ] satisfies ChatSummary[],
  messages: [
    {
      id: "customers-1",
      role: "user",
      parts: [
        {
          type: "text",
          text: "Add a customers table to my dashboard with search, status filters and an export button. Use our theme.",
        },
      ],
    },
    {
      id: "customers-2",
      role: "assistant",
      runId: "run-customers",
      parts: [
        {
          type: "checkpoint",
          id: "before-customers",
          label: "before 3 files changed",
          description:
            "page.tsx, columns.tsx and api.ts go back to how they were before this reply. The conversation stays.",
        },
        {
          type: "reasoning",
          durationMs: 6000,
          text: "The dashboard already has a shell and theme tokens, so the table should reuse both. The registry may have a table with search, filters and export; if it does, I only need to write the columns and point it at the customers API.",
        },
        {
          type: "tool-call",
          id: "search",
          tool: "search_registry",
          label: "Searched the Kolam registry",
          detail: "data table filters export · 3 results",
          status: "succeeded",
          durationMs: 400,
          input: { query: "data table filters export" },
          output: { results: ["data-table-01", "table-facets", "table-export-csv"] },
        },
        {
          type: "tool-call",
          id: "add",
          tool: "run_command",
          label: "Ran npx kolam add data-table-01",
          detail: "Added 2 components",
          status: "succeeded",
          durationMs: 4200,
          input: { command: "npx kolam add data-table-01" },
          output: "Added data-table and data-table-01 to components/ui.",
        },
        {
          type: "tool-call",
          id: "edit",
          tool: "edit_files",
          label: "Edited 3 files",
          detail: "page.tsx, columns.tsx, api.ts · +184 −2",
          status: "succeeded",
          durationMs: 2100,
          input: {
            files: ["app/customers/page.tsx", "app/customers/columns.tsx", "app/customers/api.ts"],
          },
          output: { added: 184, removed: 2 },
        },
        {
          type: "tool-call",
          id: "types",
          tool: "run_checks",
          label: "Ran the type check",
          status: "succeeded",
          durationMs: 3000,
          input: { command: "npm run typecheck" },
          output: "No errors in 214 files.",
        },
        {
          type: "text",
          text: "I added `data-table-01` to `app/customers/page.tsx` and wired it to your API. What changed:\n\n- Search across name and email\n- Status filter chips: Active, Trial, Past due\n- Export to CSV, with the filters applied",
        },
        { type: "artifact", title: "Customers page", subtitle: "Preview · 3 files changed" },
      ],
    },
  ] satisfies ChatMessage[],
  suggestions: [
    { text: "Add a delete confirmation" },
    { text: "Make it work on phones" },
    { text: "Show the diff" },
  ] satisfies Suggestion[],
  empty: {
    heading: "What should we build?",
    suggestions: [
      { text: "Build a customers page", description: "A table with search, filters and export" },
      { text: "Fix dark mode contrast", description: "Find text that is hard to read" },
      { text: "Write tests for checkout", description: "Cards, coupons and empty baskets" },
      { text: "Explain this codebase", description: "Where things are and how they fit" },
    ] satisfies Suggestion[],
  },
  context: {
    used: 76_000,
    total: 200_000,
    breakdown: [
      { label: "Messages", tokens: 31_000 },
      { label: "Files", tokens: 33_000 },
      { label: "Tool results", tokens: 12_000 },
    ],
  },
  contextItems: [
    { id: "customers-api", name: "api/customers.ts", detail: "TypeScript · 3 KB" },
  ] satisfies ContextItem[],
  tools: [
    { id: "docs", label: "Docs search" },
    { id: "web", label: "Web" },
  ] satisfies AgentTool[],
  enabledTools: ["docs"],
  commands: [
    { name: "review", description: "Check the last change for mistakes" },
    { name: "tests", description: "Write tests for the files in context" },
    { name: "explain", description: "Say what a file does" },
    { name: "undo", description: "Take back the last change" },
  ],
  error: "The assistant stopped.",
  note: "The assistant can make mistakes. Check changes before you ship them.",
};
