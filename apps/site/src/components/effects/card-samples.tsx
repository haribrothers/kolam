"use client";

import { Avatar } from "@internal/ui/components/avatar";
import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardMedia,
  CardTitle,
} from "@internal/ui/components/card";
import { CardDeck } from "@internal/ui/components/card-deck";
import { CardPeel } from "@internal/ui/components/card-peel";
import { CardShuffle } from "@internal/ui/components/card-shuffle";
import { CardToDialog } from "@internal/ui/components/card-to-dialog";
import { EdgeGlow } from "@internal/ui/components/edge-glow";
import { EdgeTrace } from "@internal/ui/components/edge-trace";
import { FlipCard } from "@internal/ui/components/flip-card";
import { FocusGrid } from "@internal/ui/components/focus-grid";
import { FoilCard } from "@internal/ui/components/foil-card";
import { FolderOpen } from "@internal/ui/components/folder-open";
import { SideHover } from "@internal/ui/components/side-hover";
import { TiltCard, TiltLayer } from "@internal/ui/components/tilt-card";
import { KolamLineArt, LoomArt, OilLampArt } from "@internal/ui/demo/edge-glow";
import { PermitArt, PlanArt, QuoteArt, TilesArt } from "@internal/ui/demo/folder-open";
import { TicketPercentIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import * as content from "@/lib/card-content";
import type { ControlValues } from "@/lib/live-playground/controls";

/** The card effects as their playgrounds show them, each in a small made-up product. */

const { photo } = content;

const paperArt = {
  plan: <PlanArt />,
  quote: <QuoteArt />,
  tiles: <TilesArt />,
  permit: <PermitArt />,
  photos: <img src={photo("room")} alt="" className="h-14 w-full shrink-0 object-cover" />,
};
/** The papers, each with its own small drawing. */
export const drawnPapers = content.papers.map((paper) => ({
  ...paper,
  content: paperArt[paper.id],
}));

function Folder(values: ControlValues) {
  const [chosen, setChosen] = useState<string>();
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <FolderOpen
        {...values}
        label="House on Lake Road"
        items={drawnPapers}
        onSelect={({ title }) => setChosen(title)}
      />
      <p aria-live="polite" className="m-0 min-h-5 text-muted-foreground text-sm">
        {chosen ? `Opened “${chosen}”` : "Five papers, last changed on Monday"}
      </p>
    </div>
  );
}

const craftArt = { kolam: <KolamLineArt />, lamp: <OilLampArt />, loom: <LoomArt /> };

export const cardSamples: Readonly<Record<string, (values: ControlValues) => ReactNode>> = {
  "tilt-card": (values) => (
    <TiltCard {...values} className="w-80 max-w-full">
      <CardMedia>
        <img src={photo(content.lounge.image)} alt={content.lounge.alt} className="h-52" />
      </CardMedia>
      <TiltLayer depth={60} className="-mt-9 self-start">
        <Badge variant="accent">{content.lounge.badge}</Badge>
      </TiltLayer>
      <CardHeader>
        <CardTitle>{content.lounge.title}</CardTitle>
        <CardDescription>{content.lounge.text}</CardDescription>
      </CardHeader>
      <CardFooter className="justify-between">
        <span className="font-semibold text-foreground text-lg">{content.lounge.price}</span>
        <Button size="sm">{content.lounge.action}</Button>
      </CardFooter>
    </TiltCard>
  ),
  "foil-card": (values) => (
    <FoilCard
      {...values}
      name={content.pass.name}
      role={content.pass.role}
      handle={content.pass.handle}
      status={content.pass.status}
      badge={content.pass.badge}
      number={content.pass.number}
      portrait={content.pass.portrait}
      art={content.pass.art}
      action={<Button size="lg">{content.pass.action}</Button>}
    />
  ),
  "flip-card": (values) => (
    <FlipCard
      {...values}
      className="w-72 max-w-full"
      front={
        <>
          <CardMedia>
            <img
              src={photo(content.trek.image)}
              alt={content.trek.alt}
              className="h-56 object-cover"
            />
          </CardMedia>
          <CardHeader>
            <CardTitle>{content.trek.title}</CardTitle>
            <CardDescription>{content.trek.text}</CardDescription>
          </CardHeader>
        </>
      }
      back={
        <>
          <CardHeader>
            <CardTitle>{content.trek.backTitle}</CardTitle>
          </CardHeader>
          <ol className="m-0 flex list-decimal flex-col gap-2 ps-5 text-muted-foreground">
            {content.trek.days.map((day) => (
              <li key={day}>{day}</li>
            ))}
          </ol>
          <a
            href="#dates"
            className="mt-auto inline-flex items-center self-start text-accent-text underline pointer-coarse:min-h-touch-min"
          >
            {content.trek.link}
          </a>
        </>
      }
    />
  ),
  "card-deck": (values) => (
    <CardDeck {...values} label="What shop owners say">
      {content.letters.map(({ quote, name, role }) => (
        <Card key={name} padding="lg" className="h-56 w-72 max-w-full justify-between">
          <CardHeader>
            <CardTitle className="text-lg leading-normal">“{quote}”</CardTitle>
          </CardHeader>
          <CardFooter className="gap-3">
            <Avatar name={name} aria-hidden="true" />
            <span className="flex flex-col">
              <span className="font-medium text-foreground">{name}</span>
              <span className="text-muted-foreground text-xs">{role}</span>
            </span>
          </CardFooter>
        </Card>
      ))}
    </CardDeck>
  ),
  "card-shuffle": (values) => (
    <CardShuffle {...values} label="This month's journeys">
      {content.journeys.map(({ image, alt, title, text, tag }) => (
        <Card key={title} className="w-72 max-w-full">
          <CardMedia>
            <img src={photo(image)} alt={alt} className="h-40" />
          </CardMedia>
          <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{text}</CardDescription>
          </CardHeader>
          <Badge variant="accent" className="self-start">
            {tag}
          </Badge>
        </Card>
      ))}
    </CardShuffle>
  ),
  "edge-trace": (values) => (
    <EdgeTrace {...values} padding="lg" className="w-80 max-w-full">
      <CardHeader>
        <CardTitle>{content.plan.name}</CardTitle>
        <CardAction>
          <Badge variant="accent">{content.plan.badge}</Badge>
        </CardAction>
        <CardDescription>{content.plan.text}</CardDescription>
      </CardHeader>
      <p className="m-0 font-semibold text-3xl text-foreground tracking-tight">
        {content.plan.price}{" "}
        <span className="font-normal text-muted-foreground text-sm">{content.plan.per}</span>
      </p>
      <ul className="m-0 flex list-none flex-col gap-2 p-0 text-muted-foreground">
        {content.plan.points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
      <CardFooter>
        <Button className="w-full">{content.plan.action}</Button>
      </CardFooter>
    </EdgeTrace>
  ),
  // In an arch the words take the place of the drawing, under its point.
  "edge-glow": (values) => (
    <div className="grid w-full max-w-4xl gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,10rem),1fr))]">
      {content.crafts.map(({ id, title, text }) =>
        values.shape === "svg" ? (
          <EdgeGlow
            key={title}
            {...values}
            variant="interactive"
            href="#crafts"
            className="min-h-72 justify-end p-6 pt-28 text-center"
          >
            <CardHeader>
              <CardTitle>{title}</CardTitle>
              <CardDescription>{text}</CardDescription>
            </CardHeader>
          </EdgeGlow>
        ) : (
          <EdgeGlow key={title} {...values} art={craftArt[id]} variant="interactive" href="#crafts">
            <CardHeader>
              <CardTitle>{title}</CardTitle>
              <CardDescription>{text}</CardDescription>
            </CardHeader>
          </EdgeGlow>
        ),
      )}
    </div>
  ),
  "focus-grid": (values) => (
    <FocusGrid {...values} className="w-full max-w-3xl">
      {content.plates.map(({ image, alt, title, text }) => (
        <Card key={title} href={`#${image}`}>
          <CardMedia>
            <img src={photo(image)} alt={alt} className="h-36" />
          </CardMedia>
          <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{text}</CardDescription>
          </CardHeader>
        </Card>
      ))}
    </FocusGrid>
  ),
  "side-hover": (values) => (
    <div className="grid w-full max-w-2xl gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr))]">
      {content.places.map(({ image, alt, title, text, link }) => (
        <SideHover
          key={title}
          {...values}
          content={
            <>
              <h3 className="font-semibold text-lg">{title}</h3>
              <p className="m-0">{text}</p>
              <a
                href={`#${image}`}
                className="mt-1 inline-flex items-center rounded-control font-medium underline underline-offset-4 pointer-coarse:min-h-touch-min"
              >
                {link}
              </a>
            </>
          }
        >
          <img src={photo(image)} alt={alt} className="aspect-16/11" />
        </SideHover>
      ))}
    </div>
  ),
  "card-to-dialog": (values) => (
    <div className="grid w-full max-w-2xl gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr))]">
      {content.homestays.map(({ image, alt, title, place, about, facts }) => (
        <CardToDialog
          key={title}
          {...values}
          title={title}
          description={place}
          media={<img src={photo(image)} alt={alt} className="aspect-16/10" />}
          actions={<Button>Ask for dates</Button>}
        >
          <p className="m-0">{about}</p>
          <ul className="mt-3 mb-0 flex list-disc flex-col gap-1 ps-5 text-muted-foreground">
            {facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </CardToDialog>
      ))}
    </div>
  ),
  "card-peel": (values) =>
    values.shape === "sticker" ? (
      <CardPeel
        {...values}
        image={content.sticker.image}
        alt={content.sticker.alt}
        className={values.grab ? "h-80 w-full" : undefined}
      />
    ) : (
      <CardPeel
        {...values}
        className="w-80 max-w-full"
        peelLabel="Peel back the offer"
        under={
          // A small corner has room for a mark alone.
          Number(values.size) < 110 ? (
            <span className="absolute inset-0 flex items-end bg-accent p-1.5 text-accent-foreground [justify-content:inherit]">
              <TicketPercentIcon aria-hidden="true" className="size-5" />
              <span className="sr-only">{`${content.tea.offer} ${content.tea.code}`}</span>
            </span>
          ) : (
            <span className="absolute inset-0 flex flex-col justify-end bg-accent p-2.5 text-accent-foreground">
              <strong className="font-semibold text-lg">{content.tea.offer}</strong>
              <span className="font-medium">{content.tea.code}</span>
              {content.tea.until}
            </span>
          )
        }
      >
        <CardMedia>
          <img src={photo(content.tea.image)} alt={content.tea.alt} className="h-44" />
        </CardMedia>
        <CardHeader
          className={`pb-14 ${values.corner === "start" ? "text-end" : ""} ${
            // Words keep clear of the corner as it rolls over the card.
            Number(values.size) < 110 ? "" : values.corner === "start" ? "ps-24" : "pe-24"
          }`}
        >
          <CardTitle>{content.tea.title}</CardTitle>
          <CardDescription>{content.tea.text}</CardDescription>
        </CardHeader>
      </CardPeel>
    ),
  "folder-open": (values) => <Folder {...values} />,
};
