import { pickPrimitive } from "../primitives";
import * as baseUi from "./base-ui";
import * as radix from "./radix";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": baseUi.Tabs, radix: radix.Tabs } as const;

/** The implementations the surrounding PrimitivesProvider picks; demos import these. */
export const Tabs = pickPrimitive(implementations);
export const TabsList = pickPrimitive({ "base-ui": baseUi.TabsList, radix: radix.TabsList });
export const TabsTab = pickPrimitive({ "base-ui": baseUi.TabsTab, radix: radix.TabsTab });
export const TabsPanel = pickPrimitive({ "base-ui": baseUi.TabsPanel, radix: radix.TabsPanel });
export type { TabsListProps, TabsPanelProps, TabsProps, TabsTabProps } from "./styles";
