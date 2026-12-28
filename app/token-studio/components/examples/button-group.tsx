"use client";
import { ButtonGroup, ButtonGroupButton, ButtonGroupDivider, ButtonGroupText } from "../button-group";
import { Input } from "../input";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "../menu";

const Icon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d={path} />
  </svg>
);
const plus = "M8 3.5v9M3.5 8h9";
const minus = "M3.5 8h9";
const down = "m4 6 4 4 4-4";

// For actions. When one of the buttons stays pressed, use a toggle group.
export const Default = () => (
  <ButtonGroup aria-label="Message">
    <ButtonGroupButton variant="outline">Reply</ButtonGroupButton>
    <ButtonGroupButton variant="outline">Forward</ButtonGroupButton>
    <ButtonGroupButton variant="outline">Archive</ButtonGroupButton>
  </ButtonGroup>
);

export const Solid = () => (
  <ButtonGroup aria-label="Publish">
    <ButtonGroupButton>Publish</ButtonGroupButton>
    <ButtonGroupDivider />
    <ButtonGroupButton>Schedule</ButtonGroupButton>
  </ButtonGroup>
);

export const Small = () => (
  <ButtonGroup aria-label="Message" size="small">
    <ButtonGroupButton variant="outline">Reply</ButtonGroupButton>
    <ButtonGroupButton variant="outline">Forward</ButtonGroupButton>
  </ButtonGroup>
);

export const Large = () => (
  <ButtonGroup aria-label="Message" size="large">
    <ButtonGroupButton variant="outline">Reply</ButtonGroupButton>
    <ButtonGroupButton variant="outline">Forward</ButtonGroupButton>
  </ButtonGroup>
);

export const Icons = () => (
  <ButtonGroup aria-label="Zoom">
    <ButtonGroupButton variant="outline" iconOnly aria-label="Zoom out"><Icon path={minus} /></ButtonGroupButton>
    <ButtonGroupButton variant="outline" iconOnly aria-label="Zoom in"><Icon path={plus} /></ButtonGroupButton>
  </ButtonGroup>
);

export const Vertical = () => (
  <ButtonGroup aria-label="Order" orientation="vertical">
    <ButtonGroupButton variant="outline">Move up</ButtonGroupButton>
    <ButtonGroupButton variant="outline">Move down</ButtonGroupButton>
  </ButtonGroup>
);

export const SplitButton = () => (
  <ButtonGroup aria-label="Save">
    <ButtonGroupButton>Save</ButtonGroupButton>
    <ButtonGroupDivider />
    <Menu>
      <MenuTrigger render={<ButtonGroupButton iconOnly />} aria-label="More ways to save"><Icon path={down} /></MenuTrigger>
      <MenuPopup align="end">
        <MenuItem>Save a copy</MenuItem>
        <MenuItem>Save as template</MenuItem>
      </MenuPopup>
    </Menu>
  </ButtonGroup>
);

export const WithInput = () => (
  <ButtonGroup aria-label="Invite">
    <Input type="email" placeholder="deniz@example.com" aria-label="Email" />
    <ButtonGroupButton variant="outline">Invite</ButtonGroupButton>
  </ButtonGroup>
);

export const WithText = () => (
  <ButtonGroup aria-label="Copies">
    <ButtonGroupButton variant="outline" iconOnly aria-label="Fewer copies"><Icon path={minus} /></ButtonGroupButton>
    <ButtonGroupText>2 copies</ButtonGroupText>
    <ButtonGroupButton variant="outline" iconOnly aria-label="More copies"><Icon path={plus} /></ButtonGroupButton>
  </ButtonGroup>
);

export const Nested = () => (
  <ButtonGroup aria-label="Pages">
    <ButtonGroup aria-label="Go to page">
      <ButtonGroupButton variant="outline">1</ButtonGroupButton>
      <ButtonGroupButton variant="outline">2</ButtonGroupButton>
      <ButtonGroupButton variant="outline">3</ButtonGroupButton>
    </ButtonGroup>
    <ButtonGroup aria-label="Step">
      <ButtonGroupButton variant="outline">Back</ButtonGroupButton>
      <ButtonGroupButton variant="outline">Next</ButtonGroupButton>
    </ButtonGroup>
  </ButtonGroup>
);

export const Disabled = () => (
  <ButtonGroup aria-label="Message">
    <ButtonGroupButton variant="outline">Reply</ButtonGroupButton>
    <ButtonGroupButton variant="outline" disabled>Forward</ButtonGroupButton>
    <ButtonGroupButton variant="outline">Archive</ButtonGroupButton>
  </ButtonGroup>
);
