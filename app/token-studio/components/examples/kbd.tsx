"use client";
import { Button } from "@base-ui/react/button";
import { Tooltip } from "@base-ui/react/tooltip";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 } as const;

export const Default = () => <kbd className="bui-kbd">Esc</kbd>;

export const Combination = () => (
  <kbd className="bui-kbd-group">
    <kbd className="bui-kbd">Ctrl</kbd>
    <kbd className="bui-kbd">Shift</kbd>
    <kbd className="bui-kbd">P</kbd>
  </kbd>
);

export const Sequence = () => (
  <span className="bui-kbd-group">
    <kbd className="bui-kbd">G</kbd>then<kbd className="bui-kbd">I</kbd>
  </span>
);

// Symbols are read out badly or not at all, so each has its name as hidden text.
export const Symbols = () => (
  <kbd className="bui-kbd-group">
    {[["⌘", "Command"], ["⇧", "Shift"], ["↵", "Enter"]].map(([symbol, name]) => (
      <kbd className="bui-kbd" key={name}><span aria-hidden="true">{symbol}</span><span className="bui-kbd-hidden">{name}</span></kbd>
    ))}
  </kbd>
);

export const Raised = () => (
  <kbd className="bui-kbd-group">
    <kbd className="bui-kbd" data-variant="raised">Alt</kbd>
    <kbd className="bui-kbd" data-variant="raised">F4</kbd>
  </kbd>
);

export const Plain = () => (
  <kbd className="bui-kbd-group">
    <kbd className="bui-kbd" data-variant="plain">Ctrl</kbd>
    <kbd className="bui-kbd" data-variant="plain">S</kbd>
  </kbd>
);

export const Sizes = () => (
  <div style={row}>
    <kbd className="bui-kbd" data-size="small">Tab</kbd>
    <kbd className="bui-kbd">Tab</kbd>
    <kbd className="bui-kbd" data-size="large">Tab</kbd>
  </div>
);

export const InText = () => (
  <p style={{ margin: 0, lineHeight: 1.7 }}>
    Press <kbd className="bui-kbd">/</kbd> to search, or <kbd className="bui-kbd">?</kbd> for every shortcut.
  </p>
);

export const InButton = () => (
  <div style={row}>
    <Button className="bui-button" data-variant="outline">Search <kbd className="bui-kbd">/</kbd></Button>
    <Button className="bui-button">Send <kbd className="bui-kbd" data-variant="plain">Enter</kbd></Button>
  </div>
);

export const InTooltip = () => (
  <Tooltip.Provider>
    <Tooltip.Root>
      <Tooltip.Trigger className="bui-button" data-variant="outline">Save</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner className="bui-positioner" sideOffset={8}>
          <Tooltip.Popup className="bui-tooltip-popup">
            Save now <kbd className="bui-kbd" data-variant="plain" data-size="small">Ctrl S</kbd>
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  </Tooltip.Provider>
);
