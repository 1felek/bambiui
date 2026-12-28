"use client";
import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarInput, ToolbarLink, ToolbarSeparator, ToolbarToggle, ToolbarToggleGroup, type ToolbarProps } from "../toolbar";

function Formatting(props: ToolbarProps) {
  return (
    <Toolbar aria-label="Text formatting" {...props}>
      <ToolbarGroup aria-label="Style">
        <ToolbarButton aria-label="Bold"><b>B</b></ToolbarButton>
        <ToolbarButton aria-label="Italic"><i>I</i></ToolbarButton>
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarButton>Quote</ToolbarButton>
    </Toolbar>
  );
}

export const Default = () => <Formatting />;

export const Vertical = () => <Formatting orientation="vertical" />;

export const Disabled = () => <Formatting disabled />;

export const WithLink = () => (
  <Toolbar aria-label="Document">
    <ToolbarButton>Share</ToolbarButton>
    <ToolbarLink href="#history">Edited today</ToolbarLink>
  </Toolbar>
);

export const WithInput = () => (
  <Toolbar aria-label="Page">
    <ToolbarButton>Go to</ToolbarButton>
    <ToolbarInput defaultValue="12" aria-label="Page number" />
  </Toolbar>
);

export const ReadOnlyInput = () => (
  <Toolbar aria-label="Page">
    <ToolbarButton>Next</ToolbarButton>
    <ToolbarInput defaultValue="12" readOnly aria-label="Current page" />
  </Toolbar>
);

export const WithToggleGroup = () => (
  <Toolbar aria-label="Alignment">
    <ToolbarToggleGroup defaultValue={["left"]} aria-label="Align">
      <ToolbarToggle value="left">Left</ToolbarToggle>
      <ToolbarToggle value="center">Center</ToolbarToggle>
    </ToolbarToggleGroup>
  </Toolbar>
);
