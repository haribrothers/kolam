"use client";

import { Appearance, Settings01 } from "../../../blocks/settings-01/settings-01";
import { useApp } from "./dashboard-app";
import { brand, findSettingsPage, settingsNav, withAddresses } from "./navigation";
import { PageToFill } from "./page-to-fill";

/**
 * The settings pages under `/settings/`. Appearance is ready; the others show their name and wait
 * for their settings.
 */
export function SettingsPage({ page }: { page: string }) {
  const { address } = useApp();
  const link = findSettingsPage(page);
  if (!link) return null;
  return (
    <Settings01
      product={brand.name}
      backHref={address(brand.href)}
      nav={withAddresses(settingsNav, address)}
      currentPath={address(link.href)}
    >
      <main>
        {page === "appearance" ? (
          <Appearance product={brand.name} />
        ) : (
          <PageToFill
            title={link.label}
            icon={link.icon ?? "settings"}
            text="Add this page’s settings here."
          />
        )}
      </main>
    </Settings01>
  );
}
