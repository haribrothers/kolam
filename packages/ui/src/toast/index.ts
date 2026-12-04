import { pickPrimitive } from "../primitives";
import * as baseUi from "./base-ui";
import * as radix from "./radix";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": baseUi.Toaster, radix: radix.Toaster } as const;
export const toastImplementations = { "base-ui": baseUi.Toast, radix: radix.Toast } as const;

/** The implementations the surrounding PrimitivesProvider picks; demos import these. */
export const Toaster = pickPrimitive(implementations);
export const Toast = pickPrimitive(toastImplementations);
export type { ToasterProps, ToastOptions, ToastProps } from "./styles";
export { toast } from "./styles";
