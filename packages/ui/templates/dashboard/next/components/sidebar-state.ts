import { cookies } from "next/headers";

/** Whether the sidebar was left expanded on this device, from the cookie it keeps. */
export async function readSidebarOpen(): Promise<boolean> {
  return (await cookies()).get("kolam-sidebar-state")?.value !== "collapsed";
}
