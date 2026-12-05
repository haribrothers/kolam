import { DataCard } from "@/components/ui/data-card";

/** The numbers a team checks every morning, in a row of data cards. */
export function Dashboard01({ loading = false }: Dashboard01Props) {
  return (
    <section aria-label="Overview" className="grid gap-4 sm:grid-cols-3">
      <DataCard label="Active members" value={1284} trend={12} loading={loading} />
      <DataCard label="New this week" value={86} trend={4} loading={loading} />
      <DataCard label="Open invoices" value={36} trend={-4} loading={loading} />
    </section>
  );
}

export interface Dashboard01Props {
  /** Shows placeholders while the numbers load. */
  loading?: boolean;
}
