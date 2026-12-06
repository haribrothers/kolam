"use client";

import { Badge } from "../badge";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from ".";

const projects = [
  { id: "website", name: "Website refresh", detail: "12 pages, edited today", status: "Live" },
  { id: "spring", name: "Spring campaign", detail: "4 pages, edited yesterday", status: "Draft" },
  { id: "help", name: "Help centre", detail: "31 pages, edited last week", status: "Live" },
  { id: "handbook", name: "Team handbook", detail: "9 pages, edited in May", status: "Draft" },
];

export function CardLinkedCardsDemo() {
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-4 sm:grid-cols-2">
      {projects.map((project) => (
        // With an href the whole card is one link, named by its title.
        <Card key={project.id} href={`#${project.id}`} variant="interactive">
          <CardHeader>
            <CardTitle>{project.name}</CardTitle>
            <CardAction>
              <Badge variant={project.status === "Live" ? "success" : "secondary"}>
                {project.status}
              </Badge>
            </CardAction>
            <CardDescription>{project.detail}</CardDescription>
          </CardHeader>
        </Card>
      ))}
    </div>
  );
}
