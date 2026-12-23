"use client";

import { Avatar } from "../../../src/avatar";
import { Button } from "../../../src/button";
import { Icon } from "../../../src/icon";
import { Item, ItemActions, ItemContent, ItemGroup, ItemMedia, ItemTitle } from "../../../src/item";
import { useAddress } from "./blog-app";
import { author, selectedWork, subscribe } from "./site";
import { authorAvatar } from "./site-frame";
import { SubscribeCard } from "./subscribe";

/** Who writes here, how to follow, and what else they made. */
export function SideColumn() {
  return (
    <aside aria-label={`About ${author.name}`} className="flex flex-col gap-7">
      <AuthorCard />
      <SubscribeCard onSubscribe={subscribe} />
      <SelectedWork />
    </aside>
  );
}

function AuthorCard() {
  const address = useAddress();
  return (
    <section aria-labelledby="author">
      <span aria-hidden="true" className="flex">
        <Avatar name={author.name} size="xl" className={`size-16! text-xl! ${authorAvatar}`} />
      </span>
      <h2 id="author" className="mt-4 font-semibold text-base">
        {author.name}
      </h2>
      <p className="mt-1.5 text-pretty text-muted-foreground text-sm leading-relaxed">
        {author.bio}
      </p>
      <Button
        variant="link"
        className="mt-1.5 -ms-0.5 px-0.5!"
        endIcon={<Icon name="arrow-right" />}
        render={<a href={address("/about")} />}
      >
        More about me
      </Button>
    </section>
  );
}

function SelectedWork() {
  return (
    <section aria-labelledby="selected-work">
      <h2 id="selected-work" className="font-semibold text-sm">
        Selected work
      </h2>
      <ItemGroup className="mt-1.5 gap-0!">
        {selectedWork.map(({ title, year, colour }) => (
          <Item key={title} size="sm" className="min-h-8! border-0! bg-transparent! px-0! py-0.5!">
            <ItemMedia>
              <span
                aria-hidden="true"
                className="size-2 rounded-full"
                style={{ background: colour }}
              />
            </ItemMedia>
            <ItemContent>
              <ItemTitle className="font-normal">{title}</ItemTitle>
            </ItemContent>
            <ItemActions className="text-muted-foreground text-xs tabular-nums">{year}</ItemActions>
          </Item>
        ))}
      </ItemGroup>
    </section>
  );
}
