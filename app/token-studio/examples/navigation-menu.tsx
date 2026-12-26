"use client";
import { NavigationMenu } from "@base-ui/react/navigation-menu";

const links = [
  { href: "#tokens", title: "Tokens", text: "Color, spacing, shape and type." },
  { href: "#components", title: "Components", text: "Styles for every Base UI part." },
];

function Site({ side, ...root }: NavigationMenu.Root.Props & { side?: "bottom" | "right" }) {
  return (
    <NavigationMenu.Root className="bui-navigation-menu" {...root}>
      <NavigationMenu.List className="bui-navigation-menu-list">
        <NavigationMenu.Item>
          <NavigationMenu.Trigger className="bui-navigation-menu-trigger">
            Product
            <NavigationMenu.Icon className="bui-navigation-menu-icon">
              <Chevron />
            </NavigationMenu.Icon>
          </NavigationMenu.Trigger>
          <NavigationMenu.Content className="bui-navigation-menu-content">
            {links.map((link) => (
              <NavigationMenu.Link key={link.href} className="bui-navigation-menu-link" href={link.href}>
                <span className="bui-navigation-menu-link-title">{link.title}</span>
                <span className="bui-navigation-menu-link-description">{link.text}</span>
              </NavigationMenu.Link>
            ))}
          </NavigationMenu.Content>
        </NavigationMenu.Item>
        <NavigationMenu.Item>
          <NavigationMenu.Link className="bui-navigation-menu-trigger" href="#pricing" active>Pricing</NavigationMenu.Link>
        </NavigationMenu.Item>
      </NavigationMenu.List>
      <NavigationMenu.Portal>
        <NavigationMenu.Positioner className="bui-positioner bui-navigation-menu-positioner" sideOffset={8} align="start" side={side}>
          <NavigationMenu.Popup className="bui-navigation-menu-popup">
            <NavigationMenu.Viewport className="bui-navigation-menu-viewport" />
          </NavigationMenu.Popup>
        </NavigationMenu.Positioner>
      </NavigationMenu.Portal>
    </NavigationMenu.Root>
  );
}

export const Default = () => <Site />;

export const Vertical = () => <Site orientation="vertical" data-orientation="vertical" side="right" />;

export const SlowerOpening = () => <Site delay={400} />;

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}
