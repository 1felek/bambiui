"use client";
import {
  NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuLinkDescription, NavigationMenuLinkTitle, NavigationMenuList, NavigationMenuPopup, NavigationMenuTrigger, NavigationMenuTriggerLink,
  type NavigationMenuPopupProps, type NavigationMenuProps,
} from "../navigation-menu";

const links = [
  { href: "#tokens", title: "Tokens", text: "Color, spacing, shape and type." },
  { href: "#components", title: "Components", text: "Styles for every Base UI part." },
];

const Site = ({ side, ...root }: NavigationMenuProps & Pick<NavigationMenuPopupProps, "side">) => (
  <NavigationMenu {...root}>
    <NavigationMenuList>
      <NavigationMenuItem>
        <NavigationMenuTrigger>Product</NavigationMenuTrigger>
        <NavigationMenuContent>
          {links.map((link) => (
            <NavigationMenuLink key={link.href} href={link.href}>
              <NavigationMenuLinkTitle>{link.title}</NavigationMenuLinkTitle>
              <NavigationMenuLinkDescription>{link.text}</NavigationMenuLinkDescription>
            </NavigationMenuLink>
          ))}
        </NavigationMenuContent>
      </NavigationMenuItem>
      <NavigationMenuItem>
        <NavigationMenuTriggerLink href="#pricing" active>Pricing</NavigationMenuTriggerLink>
      </NavigationMenuItem>
    </NavigationMenuList>
    <NavigationMenuPopup align="start" side={side} />
  </NavigationMenu>
);

export const Default = () => <Site />;

export const Vertical = () => <Site orientation="vertical" side="right" />;

export const SlowerOpening = () => <Site delay={400} />;
