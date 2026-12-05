"use client";

import { useSyncExternalStore } from "react";
import { isApplePlatform, type KbdProps, kbdStyles, keyLabel } from "./styles";

const styles = kbdStyles();
const noSubscription = () => () => {};

/**
 * Shows a key or a shortcut, one box per key. `mod` reads ⌘ on Apple devices and Ctrl elsewhere;
 * the server renders the Ctrl form and the browser switches after hydration.
 */
export function Kbd({ keys, className, ...props }: KbdProps) {
  const mac = useSyncExternalStore(noSubscription, isApplePlatform, () => false);
  return (
    <kbd data-slot="kbd" className={styles.root({ className })} {...props}>
      {keys.map((key, index) => {
        const { shown, spoken } = keyLabel(key, mac);
        return (
          <kbd key={`${index}-${key}`} data-slot="kbd-key" className={styles.key()}>
            {spoken ? (
              <>
                <span aria-hidden="true">{shown}</span>
                <span className="sr-only">{spoken}</span>
              </>
            ) : (
              shown
            )}
          </kbd>
        );
      })}
    </kbd>
  );
}
