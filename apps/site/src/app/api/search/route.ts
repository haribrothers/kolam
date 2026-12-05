import { createFromSource } from "fumadocs-core/search/server";
import { source } from "@/lib/source";

// Searches the pages this build publishes; pages left out of the build have no search entry.
export const { GET } = createFromSource(source);
