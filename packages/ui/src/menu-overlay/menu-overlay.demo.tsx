import { MenuOverlay, type MenuOverlayProps } from ".";
import { MenuScreen } from "./menu-overlay";

const links = [
  { label: "Stays", href: "#stays" },
  { label: "Journeys", href: "#journeys" },
  { label: "Kitchen", href: "#kitchen" },
  { label: "Journal", href: "#journal" },
];

export function MenuOverlayDemo() {
  return (
    <MenuOverlay
      logo={<strong className="font-semibold">Neem House</strong>}
      links={links}
      current="#stays"
      footer="12 Beach Road, Varkala"
    />
  );
}

/** The open menu as a picture, for a scene that has no room for a dialog. Nothing in it works. */
export function MenuPicture({
  closing = false,
  bar,
  ...props
}: Pick<MenuOverlayProps, "links" | "logo" | "style" | "color" | "color2"> & {
  closing?: boolean;
  bar: () => HTMLElement | null;
}) {
  return (
    <div inert aria-hidden="true" className="absolute inset-0">
      <MenuScreen
        style="list"
        color="accent"
        color2="chart-2"
        numbers
        side="end"
        panels={2}
        bounce={0.3}
        label="Main"
        menuLabel="Menu"
        closeLabel="Close menu"
        still={false}
        {...props}
        closing={closing}
        bar={bar}
        close={(className, contents) => <span className={className}>{contents}</span>}
        onClosed={() => {}}
        onLeave={() => {}}
        onOver={() => {}}
      />
    </div>
  );
}
