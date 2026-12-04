import { pickPrimitive } from "../primitives";
import * as baseUi from "./base-ui";
import * as radix from "./radix";

export type {
  SidebarGroupProps,
  SidebarItemProps,
  SidebarProps,
  SidebarProviderProps,
  SidebarSectionProps,
  SidebarState,
  SidebarSubItemProps,
  SidebarTriggerProps,
} from "./styles";
export { defaultSidebarStorageKey, sidebarStateFromCookie, useSidebar } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": baseUi.Sidebar, radix: radix.Sidebar } as const;
export const providerImplementations = {
  "base-ui": baseUi.SidebarProvider,
  radix: radix.SidebarProvider,
} as const;

/** The implementations the surrounding PrimitivesProvider picks; demos import these. */
export const Sidebar = pickPrimitive(implementations);
export const SidebarProvider = pickPrimitive(providerImplementations);
export const SidebarHeader = pickPrimitive({
  "base-ui": baseUi.SidebarHeader,
  radix: radix.SidebarHeader,
});
export const SidebarContent = pickPrimitive({
  "base-ui": baseUi.SidebarContent,
  radix: radix.SidebarContent,
});
export const SidebarFooter = pickPrimitive({
  "base-ui": baseUi.SidebarFooter,
  radix: radix.SidebarFooter,
});
export const SidebarGroup = pickPrimitive({
  "base-ui": baseUi.SidebarGroup,
  radix: radix.SidebarGroup,
});
export const SidebarItem = pickPrimitive({
  "base-ui": baseUi.SidebarItem,
  radix: radix.SidebarItem,
});
export const SidebarSubItem = pickPrimitive({
  "base-ui": baseUi.SidebarSubItem,
  radix: radix.SidebarSubItem,
});
export const SidebarTrigger = pickPrimitive({
  "base-ui": baseUi.SidebarTrigger,
  radix: radix.SidebarTrigger,
});
export const SidebarRail = pickPrimitive({
  "base-ui": baseUi.SidebarRail,
  radix: radix.SidebarRail,
});
export const SidebarInset = pickPrimitive({
  "base-ui": baseUi.SidebarInset,
  radix: radix.SidebarInset,
});
