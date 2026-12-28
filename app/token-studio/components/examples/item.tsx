"use client";
import { Avatar, AvatarFallback } from "../avatar";
import { Button } from "../button";
import { Item, ItemActions, ItemChevron, ItemContent, ItemDescription, ItemFooter, ItemGroup, ItemHeader, ItemImage, ItemMedia, ItemTitle } from "../item";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "../menu";

const cover =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' fill='%23c9d7e8'/%3E%3Cpath d='M0 40 14 18l8 10 6-7 12 19z' fill='%23455a75'/%3E%3C/svg%3E";

const Folder = () => (
  <svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 12.5v-9h4l1.5 2H14v7z" />
  </svg>
);

const Person = ({ initials }: { initials: string }) => (
  <ItemMedia>
    <Avatar aria-hidden="true"><AvatarFallback>{initials}</AvatarFallback></Avatar>
  </ItemMedia>
);

export const Default = () => (
  <Item>
    <ItemContent>
      <ItemTitle>Weekly report</ItemTitle>
      <ItemDescription>Sent every Monday.</ItemDescription>
    </ItemContent>
    <ItemActions><Button variant="outline">Edit</Button></ItemActions>
  </Item>
);

export const Outline = () => (
  <Item variant="outline">
    <ItemContent>
      <ItemTitle>Two-step sign-in</ItemTitle>
      <ItemDescription>Ask for a code on new devices.</ItemDescription>
    </ItemContent>
    <ItemActions><Button variant="soft">Turn on</Button></ItemActions>
  </Item>
);

export const Filled = () => (
  <Item variant="filled">
    <ItemContent>
      <ItemTitle>Storage</ItemTitle>
      <ItemDescription>12 of 50 GB used.</ItemDescription>
    </ItemContent>
  </Item>
);

export const Small = () => (
  <Item variant="outline" size="small">
    <ItemContent><ItemTitle>Notes.pdf</ItemTitle></ItemContent>
    <ItemActions>240 KB</ItemActions>
  </Item>
);

export const WithIcon = () => (
  <Item variant="outline">
    <ItemMedia variant="icon"><Folder /></ItemMedia>
    <ItemContent>
      <ItemTitle>Contracts</ItemTitle>
      <ItemDescription>14 files</ItemDescription>
    </ItemContent>
  </Item>
);

export const WithAvatar = () => (
  <Item variant="outline">
    <Person initials="DA" />
    <ItemContent>
      <ItemTitle>Deniz Acar</ItemTitle>
      <ItemDescription>Editor</ItemDescription>
    </ItemContent>
  </Item>
);

export const WithImage = () => (
  <Item variant="outline">
    <ItemMedia><ItemImage src={cover} alt="" /></ItemMedia>
    <ItemContent>
      <ItemTitle>Ridge walk</ItemTitle>
      <ItemDescription>14 km, 5 hours</ItemDescription>
    </ItemContent>
  </Item>
);

export const LinkItem = () => (
  <Item variant="outline" render={<a href="#billing" />}>
    <ItemContent render={<span />}>
      <ItemTitle>Billing</ItemTitle>
      <ItemDescription>Plan, card and invoices.</ItemDescription>
    </ItemContent>
    <ItemActions render={<span />}><ItemChevron /></ItemActions>
  </Item>
);

export const WithMenu = () => (
  <Item variant="outline">
    <Person initials="EK" />
    <ItemContent>
      <ItemTitle>Ela Kaya</ItemTitle>
      <ItemDescription>Viewer</ItemDescription>
    </ItemContent>
    <ItemActions>
      <Menu>
        <MenuTrigger render={<Button variant="ghost" />} aria-label="Actions for Ela Kaya">⋯</MenuTrigger>
        <MenuPopup align="end">
          <MenuItem>Make editor</MenuItem>
          <MenuItem tone="danger">Remove</MenuItem>
        </MenuPopup>
      </Menu>
    </ItemActions>
  </Item>
);

export const HeaderAndFooter = () => (
  <Item variant="outline">
    <ItemHeader><span>Invoice</span><span>INV-104</span></ItemHeader>
    <ItemContent>
      <ItemTitle>Forest Ltd</ItemTitle>
      <ItemDescription>Kitchen drawings, second round.</ItemDescription>
    </ItemContent>
    <ItemFooter><span>Due January 14</span><span>$1,200</span></ItemFooter>
  </Item>
);

export const Group = () => (
  <ItemGroup>
    {[{ initials: "DA", name: "Deniz Acar", role: "Editor" }, { initials: "EK", name: "Ela Kaya", role: "Viewer" }].map(({ initials, name, role }) => (
      <li key={name}>
        <Item variant="outline" size="small">
          <Person initials={initials} />
          <ItemContent><ItemTitle>{name}</ItemTitle></ItemContent>
          <ItemActions>{role}</ItemActions>
        </Item>
      </li>
    ))}
  </ItemGroup>
);

export const DividedGroup = () => (
  <ItemGroup divided>
    {[["Subtotal", "$1,000"], ["Tax", "$200"], ["Total", "$1,200"]].map(([label, amount]) => (
      <li key={label}>
        <Item size="small">
          <ItemContent><ItemTitle>{label}</ItemTitle></ItemContent>
          <ItemActions>{amount}</ItemActions>
        </Item>
      </li>
    ))}
  </ItemGroup>
);
