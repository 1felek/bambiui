"use client";
import { Button } from "../button";
import { Kbd, KbdGroup, KbdHidden } from "../kbd";
import { Tooltip, TooltipPopup, TooltipProvider, TooltipTrigger } from "../tooltip";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 } as const;

export const Default = () => <Kbd>Esc</Kbd>;

export const Combination = () => <KbdGroup><Kbd>Ctrl</Kbd><Kbd>Shift</Kbd><Kbd>P</Kbd></KbdGroup>;

export const Sequence = () => <KbdGroup render={<span />}><Kbd>G</Kbd>then<Kbd>I</Kbd></KbdGroup>;

// Symbols are read out badly or not at all, so each has its name as hidden text.
export const Symbols = () => (
  <KbdGroup>
    {[["⌘", "Command"], ["⇧", "Shift"], ["↵", "Enter"]].map(([symbol, name]) => (
      <Kbd key={name}><span aria-hidden="true">{symbol}</span><KbdHidden>{name}</KbdHidden></Kbd>
    ))}
  </KbdGroup>
);

export const Raised = () => <KbdGroup><Kbd variant="raised">Alt</Kbd><Kbd variant="raised">F4</Kbd></KbdGroup>;

export const Plain = () => <KbdGroup><Kbd variant="plain">Ctrl</Kbd><Kbd variant="plain">S</Kbd></KbdGroup>;

export const Sizes = () => (
  <div style={row}>
    <Kbd size="small">Tab</Kbd>
    <Kbd>Tab</Kbd>
    <Kbd size="large">Tab</Kbd>
  </div>
);

export const InText = () => (
  <p style={{ margin: 0, lineHeight: 1.7 }}>
    Press <Kbd>/</Kbd> to search, or <Kbd>?</Kbd> for every shortcut.
  </p>
);

export const InButton = () => (
  <div style={row}>
    <Button variant="outline">Search <Kbd>/</Kbd></Button>
    <Button>Send <Kbd variant="plain">Enter</Kbd></Button>
  </div>
);

export const InTooltip = () => (
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger render={<Button variant="outline" />}>Save</TooltipTrigger>
      <TooltipPopup>Save now <Kbd variant="plain" size="small">Ctrl S</Kbd></TooltipPopup>
    </Tooltip>
  </TooltipProvider>
);
