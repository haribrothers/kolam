export type ServiceStatus = "operational" | "degraded" | "down";

/** What the block shows when it gets no `errorId` of its own. */
export const lumen = {
  errorId: "err_7f2c19a4",
  status: "degraded" as ServiceStatus,
  statusHref: "/status",
};
