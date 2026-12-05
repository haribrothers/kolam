"use client";

import { Dialog, NavigationMenu as RadixNavigationMenu } from "radix-ui";
import { useContext, useState } from "react";
import {
  type NavigationMenuItem,
  type NavigationMenuLinkProps,
  NavigationMenuPlace,
  type NavigationMenuProps,
  navigationMenuStyles,
} from "./styles";

const styles = navigationMenuStyles();

/**
 * Top-level site links with panels. Tab moves between triggers, Enter or Down opens a panel and
 * Esc closes it, returning focus to its trigger. Under 640 px the links move into a sheet.
 */
export function NavigationMenu({
  items,
  defaultValue,
  "aria-label": ariaLabel = "Main",
  sheetTitle = "Menu",
  container,
  className,
}: NavigationMenuProps) {
  const [value, setValue] = useState(defaultValue ?? "");
  return (
    <RadixNavigationMenu.Root
      value={value}
      onValueChange={setValue}
      aria-label={ariaLabel}
      data-slot="navigation-menu"
      className={styles.root({ className })}
    >
      <RadixNavigationMenu.List className={styles.list()}>
        {items.map((item) => (
          <RadixNavigationMenu.Item key={item.label} value={item.label} className={styles.item()}>
            {item.content != null ? (
              <>
                <RadixNavigationMenu.Trigger
                  data-slot="navigation-menu-trigger"
                  className={styles.trigger()}
                  onKeyDown={(event) => {
                    // Radix opens a panel with Enter or Space only; Down opens it too.
                    if (event.key === "ArrowDown" && value !== item.label) {
                      event.preventDefault();
                      setValue(item.label);
                    }
                  }}
                >
                  {item.label}
                </RadixNavigationMenu.Trigger>
                <RadixNavigationMenu.Content
                  data-slot="navigation-menu-panel"
                  className={styles.popup({ class: styles.inlinePanel() })}
                >
                  <div className={styles.panel()}>{item.content}</div>
                </RadixNavigationMenu.Content>
              </>
            ) : (
              <RadixNavigationMenu.Link href={item.href} className={styles.trigger()}>
                {item.label}
              </RadixNavigationMenu.Link>
            )}
          </RadixNavigationMenu.Item>
        ))}
      </RadixNavigationMenu.List>
      <PhoneSheet items={items} title={sheetTitle} container={container} />
    </RadixNavigationMenu.Root>
  );
}

/** A link in a panel, with an optional icon and description. */
export function NavigationMenuLink({
  href,
  title,
  description,
  icon,
  active,
  className,
}: NavigationMenuLinkProps) {
  const place = useContext(NavigationMenuPlace);
  const content = (
    <>
      {icon ? <span className={styles.linkIcon()}>{icon}</span> : null}
      <span className={styles.linkBody()}>
        <span className={styles.linkTitle()}>{title}</span>
        {description ? <span className={styles.linkDescription()}>{description}</span> : null}
      </span>
    </>
  );
  if (place === "sheet") {
    return (
      <a
        href={href}
        aria-current={active ? "page" : undefined}
        className={styles.link({ className })}
      >
        {content}
      </a>
    );
  }
  return (
    <RadixNavigationMenu.Link
      href={href}
      active={active}
      data-slot="navigation-menu-link"
      className={styles.link({ className })}
    >
      {content}
    </RadixNavigationMenu.Link>
  );
}

/** The same links in a sheet from the side, for screens under 640 px. */
function PhoneSheet({
  items,
  title,
  container,
}: {
  items: NavigationMenuItem[];
  title: string;
  container?: HTMLElement | null;
}) {
  return (
    <Dialog.Root>
      <Dialog.Trigger
        aria-label={title}
        data-slot="navigation-menu-sheet-trigger"
        className={styles.menuButton()}
      >
        <MenuIcon />
      </Dialog.Trigger>
      <Dialog.Portal container={container ?? undefined}>
        <Dialog.Overlay className={styles.backdrop()} />
        <Dialog.Content
          data-slot="navigation-menu-sheet"
          aria-describedby={undefined}
          className={styles.sheet()}
        >
          <div className={styles.sheetHeader()}>
            <Dialog.Title className={styles.sheetTitle()}>{title}</Dialog.Title>
            <Dialog.Close aria-label="Close" className={styles.sheetClose()}>
              <CloseIcon />
            </Dialog.Close>
          </div>
          <NavigationMenuPlace value="sheet">
            <SheetLinks items={items} />
          </NavigationMenuPlace>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SheetLinks({ items }: { items: NavigationMenuItem[] }) {
  return (
    <ul className={styles.sheetList()}>
      {items.map((item) => (
        <li key={item.label} className={styles.sheetGroup()}>
          {item.content != null ? (
            <>
              <p className={styles.sheetHeading()}>{item.label}</p>
              <div className={styles.sheetGroup()}>{item.content}</div>
            </>
          ) : (
            <a href={item.href} className={styles.sheetLink()}>
              {item.label}
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

function MenuIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}
