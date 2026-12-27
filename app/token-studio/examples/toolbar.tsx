"use client";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Toolbar } from "@base-ui/react/toolbar";

function Formatting(props: Toolbar.Root.Props) {
  return (
    <Toolbar.Root className="bui-toolbar" aria-label="Text formatting" {...props}>
      <Toolbar.Group className="bui-toolbar-group" aria-label="Style">
        <Toolbar.Button className="bui-toolbar-button" aria-label="Bold"><b>B</b></Toolbar.Button>
        <Toolbar.Button className="bui-toolbar-button" aria-label="Italic"><i>I</i></Toolbar.Button>
      </Toolbar.Group>
      <Toolbar.Separator className="bui-toolbar-separator" />
      <Toolbar.Button className="bui-toolbar-button">Quote</Toolbar.Button>
    </Toolbar.Root>
  );
}

export const Default = () => <Formatting />;

export const Vertical = () => <Formatting orientation="vertical" />;

export const Disabled = () => <Formatting disabled />;

export const WithLink = () => (
  <Toolbar.Root className="bui-toolbar" aria-label="Document">
    <Toolbar.Button className="bui-toolbar-button">Share</Toolbar.Button>
    <Toolbar.Link className="bui-toolbar-link" href="#history">Edited today</Toolbar.Link>
  </Toolbar.Root>
);

export const WithInput = () => (
  <Toolbar.Root className="bui-toolbar" aria-label="Page">
    <Toolbar.Button className="bui-toolbar-button">Go to</Toolbar.Button>
    <Toolbar.Input className="bui-toolbar-input" defaultValue="12" aria-label="Page number" />
  </Toolbar.Root>
);

export const ReadOnlyInput = () => (
  <Toolbar.Root className="bui-toolbar" aria-label="Page">
    <Toolbar.Button className="bui-toolbar-button">Next</Toolbar.Button>
    <Toolbar.Input className="bui-toolbar-input" defaultValue="12" readOnly aria-label="Current page" />
  </Toolbar.Root>
);

export const WithToggleGroup = () => (
  <Toolbar.Root className="bui-toolbar" aria-label="Alignment">
    <ToggleGroup className="bui-toolbar-group" defaultValue={["left"]} aria-label="Align">
      <Toolbar.Button className="bui-toolbar-button" render={<Toggle />} value="left">Left</Toolbar.Button>
      <Toolbar.Button className="bui-toolbar-button" render={<Toggle />} value="center">Center</Toolbar.Button>
    </ToggleGroup>
  </Toolbar.Root>
);
