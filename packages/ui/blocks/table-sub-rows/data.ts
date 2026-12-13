// Fictional organisations, their teams and the teams' squads. Replace them with your own records.

export interface Workspace {
  id: string;
  name: string;
  /** Who leads it. */
  lead: string;
  seats: number;
  /** Monthly spend in US dollars. */
  spend: number;
  teams?: Workspace[];
}

export const workspaces: Workspace[] = [
  {
    id: "asterlabs",
    name: "Aster Labs",
    lead: "Meera Iyer",
    seats: 64,
    spend: 4810,
    teams: [
      {
        id: "asterlabs-product",
        name: "Product",
        lead: "Rahul Mehta",
        seats: 34,
        spend: 2560,
        teams: [
          { id: "asterlabs-web", name: "Web", lead: "Ananya Rao", seats: 18, spend: 1350 },
          {
            id: "asterlabs-mobile",
            name: "Mobile",
            lead: "Kenji Watanabe",
            seats: 16,
            spend: 1210,
          },
        ],
      },
      { id: "asterlabs-design", name: "Design", lead: "Kavya Subramanian", seats: 12, spend: 900 },
      { id: "asterlabs-support", name: "Support", lead: "Amara Okafor", seats: 18, spend: 1350 },
    ],
  },
  {
    id: "nordwerk",
    name: "Nordwerk",
    lead: "Hannah Becker",
    seats: 48,
    spend: 3600,
    teams: [
      {
        id: "nordwerk-engineering",
        name: "Engineering",
        lead: "Jonas Weber",
        seats: 30,
        spend: 2250,
      },
      { id: "nordwerk-sales", name: "Sales", lead: "Chloe Dubois", seats: 18, spend: 1350 },
    ],
  },
  {
    id: "ledgerly",
    name: "Ledgerly",
    lead: "Arjun Shah",
    seats: 24,
    spend: 1920,
    teams: [
      { id: "ledgerly-finance", name: "Finance", lead: "Priya Nair", seats: 14, spend: 1120 },
      { id: "ledgerly-ops", name: "Operations", lead: "Diego Fernández", seats: 10, spend: 800 },
    ],
  },
  { id: "tidepool", name: "Tidepool", lead: "Priya Nair", seats: 16, spend: 1280 },
];
