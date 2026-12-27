// Sample content for a fictional product. Replace it with your own, or pass your own as props.

export interface FooterLink {
  label: string;
  href: string;
}

export interface FooterColumn {
  title: string;
  links: FooterLink[];
}

const links = (...labels: string[]): FooterLink[] =>
  labels.map((label) => ({ label, href: `#${label.toLowerCase().replaceAll(" ", "-")}` }));

/** What the footer shows when it gets no `brand` of its own. */
export const lumen = {
  brand: "Lumen",
  tagline: "Product notes, once a month.",
  columns: [
    { title: "Product", links: links("Dashboards", "AI insights", "Integrations", "Changelog") },
    { title: "Company", links: links("About", "Customers", "Careers", "Press") },
    { title: "Resources", links: links("Docs", "Guides", "API", "Status") },
    { title: "Legal", links: links("Privacy", "Terms", "DPA", "Security") },
  ] as FooterColumn[],
  copyright: "© 2026 Lumen Analytics, Inc.",
  status: "All systems normal",
  links: links("Privacy", "Terms"),
};
