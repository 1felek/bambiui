"use client";
import * as React from "react";
import { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuLinkTitle, NavigationMenuList, NavigationMenuPopup, NavigationMenuTrigger, NavigationMenuTriggerLink, type NavigationMenuPopupProps } from "../components/bui/navigation-menu";
import { Case, Given, note, Placed, pressed, root, useHeld } from "../kit";

type SiteProps = Omit<React.ComponentProps<typeof NavigationMenu<string>>, "children"> & { popup?: NavigationMenuPopupProps };
const list = (
  <NavigationMenuList>
    <NavigationMenuItem value="product"><NavigationMenuTrigger>Product</NavigationMenuTrigger><NavigationMenuContent><NavigationMenuLink href="#tokens"><NavigationMenuLinkTitle>Tokens</NavigationMenuLinkTitle></NavigationMenuLink></NavigationMenuContent></NavigationMenuItem>
    <NavigationMenuItem><NavigationMenuTriggerLink href="#pricing">Pricing</NavigationMenuTriggerLink></NavigationMenuItem>
  </NavigationMenuList>
);
const Site = ({ popup, ...props }: SiteProps) => <NavigationMenu<string> {...props}>{list}<NavigationMenuPopup {...popup} /></NavigationMenu>;

export default function Page() {
  const [item, change] = useHeld<string | null>(null);
  return (
    <>
      <Case name="Own"><NavigationMenu<string> ref={root} className="own" onPointerDown={pressed} aria-label="Shop" onValueChange={(item) => note("own", item)}>{list}<NavigationMenuPopup /></NavigationMenu></Case>
      <Given><Site aria-label="Shop" defaultValue="product" /></Given>
      <Case name="Held"><Site aria-label="Blog" value={item} onValueChange={change} /></Case>
      <Case name="Default"><Site aria-label="Site" /></Case>
      <Case name="Vertical"><Site aria-label="Side" orientation="vertical" popup={{ side: "right" }} /></Case>
      <Case name="Disabled"><NavigationMenu aria-label="Off"><NavigationMenuList><NavigationMenuItem><NavigationMenuTrigger disabled onClick={() => note("Disabled")}>Product</NavigationMenuTrigger></NavigationMenuItem></NavigationMenuList></NavigationMenu></Case>
      <Case name="ReadOnly"><NavigationMenu aria-label="Fixed"><NavigationMenuList><NavigationMenuItem><NavigationMenuTrigger data-readonly="">Product</NavigationMenuTrigger></NavigationMenuItem></NavigationMenuList></NavigationMenu></Case>
      <Placed>{(container) => <Site aria-label="Placed" popup={{ side: "right", sideOffset: 14, portal: { container } }} />}</Placed>
    </>
  );
}
