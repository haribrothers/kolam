import { Dashboard01 } from "@/components/blocks/dashboard-01/dashboard-01";

export default {
  states: {
    default: () => <Dashboard01 />,
    loading: () => <Dashboard01 loading />,
  },
};
