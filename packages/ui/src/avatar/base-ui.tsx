"use client";

import { Avatar as BaseAvatar } from "@base-ui/react/avatar";
import {
  AvatarGroupContext,
  type AvatarGroupProps,
  type AvatarProps,
  artStyleOf,
  avatarArtImage,
  avatarLabel,
  avatarStyles,
  initialsOf,
  splitGroup,
  tintOf,
  useGroupSize,
} from "./styles";

/**
 * A person or team as a photo, initials, generated art or an icon. Initials take one of three
 * tints from the name, and art comes from the seed, so the same person always looks the same.
 * Not focusable unless it links somewhere.
 */
export function Avatar({
  src,
  alt,
  name,
  size,
  shape,
  status,
  seed,
  fallback = "initials",
  className,
  children,
  ...props
}: AvatarProps) {
  const groupSize = useGroupSize();
  const initials = initialsOf(name ?? seed);
  const tintSource = seed ?? name;
  const artStyle = artStyleOf(fallback);
  const art = artStyle && tintSource && !children ? avatarArtImage(tintSource, artStyle) : null;
  const styles = avatarStyles({
    size: size ?? groupSize ?? "md",
    shape,
    status,
    tint: art ? "art" : initials && tintSource ? tintOf(tintSource) : "none",
    inGroup: groupSize !== null,
  });
  const label = avatarLabel(alt ?? name, status);
  return (
    <span
      data-slot="avatar"
      // Named, it is one image to screen readers; unnamed, it is decoration they skip.
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      className={styles.root({ className })}
      {...props}
    >
      <BaseAvatar.Root className={styles.frame()}>
        {src ? (
          <BaseAvatar.Image data-slot="avatar-image" src={src} alt="" className={styles.image()} />
        ) : null}
        <BaseAvatar.Fallback data-slot="avatar-fallback" className={styles.fallback()}>
          {children ?? art ?? (initials || <PersonIcon />)}
        </BaseAvatar.Fallback>
      </BaseAvatar.Root>
      {status ? (
        <span data-slot="avatar-status" data-status={status} className={styles.status()} />
      ) : null}
    </span>
  );
}

/** Overlapping avatars of one size; past `max` they become a "+N" count. */
export function AvatarGroup({ max, size = "md", className, children, ...props }: AvatarGroupProps) {
  const styles = avatarStyles({ size });
  const { shown, hidden } = splitGroup(children, max);
  return (
    <div data-slot="avatar-group" className={styles.group({ className })} {...props}>
      <AvatarGroupContext value={size}>{shown}</AvatarGroupContext>
      {hidden > 0 ? (
        <span data-slot="avatar-overflow" className={styles.overflow()}>
          <span aria-hidden="true">+{hidden}</span>
          <span className="sr-only">{`${hidden} more`}</span>
        </span>
      ) : null}
    </div>
  );
}

function PersonIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  );
}
