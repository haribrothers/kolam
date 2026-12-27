"use client";

import { NavigationMenu as RadixNavigationMenu } from "radix-ui";
import { useContext, useState } from "react";
import { Icon } from "../icon";
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "../sheet";
import {
  type NavigationMenuItem,
  type NavigationMenuLinkProps,
  NavigationMenuPlace,
  type NavigationMenuProps,
  navigationMenuStyles,
  useNavIndicator,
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
  sheetTitle = "Navigation",
  container,
  chevrons = false,
  className,
}: NavigationMenuProps) {
  const { rootRef, indicatorRef } = useNavIndicator();
  const [value, setValue] = useState(defaultValue ?? "");
  return (
    <RadixNavigationMenu.Root
      ref={rootRef}
      value={value}
      onValueChange={setValue}
      aria-label={ariaLabel}
      data-slot="navigation-menu"
      className={styles.root({ className })}
    >
      <RadixNavigationMenu.List className={styles.list()}>
        {items.map((item) => (
          <RadixNavigationMenu.Item
            key={item.label}
            value={item.label}
            className={styles.item({ className: item.className })}
          >
            {item.content != null ? (
              <>
                <RadixNavigationMenu.Trigger
                  data-slot="navigation-menu-trigger"
                  data-current={item.active ? "" : undefined}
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
                  {chevrons ? <Chevron /> : null}
                </RadixNavigationMenu.Trigger>
                <RadixNavigationMenu.Content
                  data-slot="navigation-menu-panel"
                  className={styles.popup({ class: styles.inlinePanel() })}
                >
                  <div className={styles.panel()}>{item.content}</div>
                </RadixNavigationMenu.Content>
              </>
            ) : (
              <RadixNavigationMenu.Link
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                data-slot="navigation-menu-row-link"
                className={styles.trigger()}
              >
                {item.label}
              </RadixNavigationMenu.Link>
            )}
          </RadixNavigationMenu.Item>
        ))}
      </RadixNavigationMenu.List>
      <span
        ref={indicatorRef}
        aria-hidden="true"
        data-slot="navigation-menu-indicator"
        className={styles.indicator()}
      />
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
    <Sheet side="left" container={container}>
      <SheetTrigger aria-label="Menu" className={styles.menuButton()} asChild>
        <button type="button" data-slot="navigation-menu-sheet-trigger">
          <MenuIcon />
        </button>
      </SheetTrigger>
      <SheetContent className={styles.sheet()}>
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <NavigationMenuPlace value="sheet">
            <SheetLinks items={items} />
          </NavigationMenuPlace>
        </SheetBody>
      </SheetContent>
    </Sheet>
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
            <a
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={styles.sheetLink()}
            >
              {item.label}
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

function Chevron() {
  return (
    <span aria-hidden="true" className={styles.chevron()}>
      <Icon name="chevron-down" size={12} />
    </span>
  );
}

function MenuIcon() {
  return <Icon name="menu" />;
}
