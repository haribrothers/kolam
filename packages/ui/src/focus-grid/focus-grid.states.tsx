import { Card, CardDescription, CardHeader, CardTitle } from "../card";
import { FocusGrid } from ".";

/** The grid at rest, with one, two and three columns. */
export function FocusGridStates() {
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      {[3, 2, 1].map((columns) => (
        <section key={columns} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">columns: {columns}</p>
          <FocusGrid columns={columns}>
            {["Indigo", "Madder", "Turmeric"].map((title) => (
              <Card key={title} href={`#${title}`}>
                <CardHeader>
                  <CardTitle>{title}</CardTitle>
                  <CardDescription>Dyed in the shade.</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </FocusGrid>
        </section>
      ))}
    </div>
  );
}
