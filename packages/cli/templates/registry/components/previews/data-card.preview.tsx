import { DataCard } from "@/components/ui/data-card";

// Every state here shows in kolam dev, in light and dark and in every theme.
export default {
  states: {
    default: () => <DataCard label="Active members" value={1284} trend={12} />,
    loading: () => <DataCard label="Active members" value={1284} loading />,
    falling: () => <DataCard label="Open invoices" value={36} trend={-4} />,
  },
};
