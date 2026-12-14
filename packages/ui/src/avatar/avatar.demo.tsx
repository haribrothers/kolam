"use client";

import { Avatar, AvatarGroup, type AvatarProps } from ".";

/** A small photo inlined as a data URL, so the demo needs no network. */
export const samplePhoto =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAIAAABvFaqvAAAA30lEQVR42q3MC2sBAQAH8P9HJCLa2iKyLGLe8z5ujuO66zwiF5k384i2tramLflYvsT/9wF+uBxa573+v9X+NupprfyuGj8L+Xte+5pKn5PKx6v4Piofh8JhUNwb+V0/t+ll3rrpVSe1bCfnzfhMj020yFh9AmUZKSFQlmE9CMoykAOgLEb1EZSlL/lBWXovD6AsXdEHytIpeUFZ2oIHlKVZcIOy6HkXKIuWvQdlUTN3oCzK8y0oSyN1A8oiJ5ygLLW4A5RFitpBWSoRGyiLGLaCspRDFlAWIWgGZSkGTFdyirk142MswgAAAABJRU5ErkJggg==";

const team = ["Asha Kumar", "Ravi Shah", "Divya Menon", "Meera Iyer", "Kiran Rao", "Sana Ali"];

export function AvatarDemo(preview: Partial<AvatarProps>) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3" data-testid="avatar-sizes">
        <Avatar size="xs" name="Meera Iyer" data-testid="avatar-xs" />
        <Avatar size="sm" name="Meera Iyer" data-testid="avatar-sm" />
        <Avatar size="md" name="Meera Iyer" data-testid="avatar-md" />
        <Avatar size="lg" name="Meera Iyer" data-testid="avatar-lg" />
        <Avatar size="xl" name="Meera Iyer" data-testid="avatar-xl" />
      </div>
      <div className="flex items-center gap-3">
        <Avatar size="lg" src={samplePhoto} name="Asha Kumar" data-testid="avatar-photo" />
        <Avatar size="lg" name="Asha Kumar" {...preview} />
        <Avatar size="lg" />
        <Avatar size="lg" src="/missing-avatar.png" name="Meera Iyer" data-testid="avatar-broken" />
        <Avatar size="lg" shape="square" name="Design Team" />
      </div>
      <div className="flex items-center gap-3">
        <Avatar size="lg" name="Asha Kumar" status="online" />
        <Avatar size="lg" name="Ravi Shah" status="away" />
        <Avatar size="lg" name="Divya Menon" status="offline" />
      </div>
      <AvatarGroup max={3} size="md" data-testid="avatar-group">
        {team.map((name) => (
          <Avatar key={name} name={name} />
        ))}
      </AvatarGroup>
      <p className="text-sm">
        Owner:{" "}
        <a href="#members" className="inline-flex rounded-full">
          <Avatar size="sm" name="Asha Kumar" />
        </a>
      </p>
    </div>
  );
}
