/** What the address of a preview asks for. Previews are built ahead of time, so the page itself reads it. */

/** The value when it is one of the allowed ones, else the fallback. */
export function pick<T extends string>(
  value: string | null | undefined,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

/** An app shell's cookie, once it was left collapsed. */
const collapsedCookie = /(?:^|; )kolam-sidebar-state=collapsed(?:;|$)/;

/** Whether an app shell was left collapsed. A frame without an origin has no cookies to read. */
export function sidebarCollapsed(): boolean {
  try {
    return collapsedCookie.test(document.cookie);
  } catch {
    return false;
  }
}

/** Set on <html> while the built page still shows its defaults and the address asks for others. */
export const previewPending = "data-preview-pending";

/**
 * Runs before the page paints: gives the page the mode, theme and direction its address asks for
 * and keeps the built defaults hidden until the page has drawn what was asked, or a sidebar that was
 * left collapsed. A frame without an origin has no cookies to read, and stops there.
 */
export const previewScript = `try{var q=new URLSearchParams(location.search);var h=document.documentElement,t=q.get("theme");if(location.search||${collapsedCookie}.test(document.cookie))h.setAttribute("${previewPending}","");if(location.search){h.setAttribute("data-mode",q.get("mode")==="dark"&&t!=="high-contrast"?"dark":"light");if(t&&t!=="kolam")h.setAttribute("data-theme",t);if(q.get("dir")==="rtl")h.setAttribute("dir","rtl")}}catch(e){}`;

export const previewPendingCss = `[${previewPending}] body{visibility:hidden}`;
