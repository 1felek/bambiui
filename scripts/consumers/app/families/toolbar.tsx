"use client";
import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarInput, ToolbarLink, ToolbarSeparator, ToolbarToggle, ToolbarToggleGroup } from "../components/bui/toolbar";
import { Case, Given, note, pressed, root, useHeld } from "../kit";

const Marks = ({ vertical }: { vertical?: boolean }) => (
  <Toolbar aria-label="Marks" orientation={vertical ? "vertical" : "horizontal"}>
    <ToolbarGroup aria-label="Weight">
      <ToolbarButton onClick={() => note("bold")}>Bold</ToolbarButton>
      <ToolbarButton>Italic</ToolbarButton>
    </ToolbarGroup>
    <ToolbarSeparator />
    <ToolbarButton>Quote</ToolbarButton>
  </Toolbar>
);

export default function Page() {
  const [side, change] = useHeld(["left"]);
  return (
    <>
      <Case name="Own">
        <Toolbar ref={root} className="own" onPointerDown={pressed} aria-label="Paragraph">
          <ToolbarToggleGroup defaultValue={["left"]} onValueChange={(side) => note("own", side)} aria-label="Side"><ToolbarToggle value="left">Left</ToolbarToggle><ToolbarToggle value="right">Right</ToolbarToggle></ToolbarToggleGroup>
        </Toolbar>
      </Case>
      <Given><Toolbar aria-label="Paragraph"><ToolbarToggleGroup defaultValue={["right"]} aria-label="Side"><ToolbarToggle value="left">Left</ToolbarToggle><ToolbarToggle value="right">Right</ToolbarToggle></ToolbarToggleGroup></Toolbar></Given>
      <Case name="Held">
        <Toolbar aria-label="Paragraph">
          <ToolbarToggleGroup value={side} onValueChange={change} aria-label="Side"><ToolbarToggle value="left">Left</ToolbarToggle><ToolbarToggle value="right">Right</ToolbarToggle></ToolbarToggleGroup>
        </Toolbar>
      </Case>
      <Case name="Default"><Marks /></Case>
      <Case name="Vertical"><Marks vertical /></Case>
      <Case name="WithLink"><Toolbar aria-label="Page"><ToolbarButton>Share</ToolbarButton><ToolbarLink href="#log">Edited today</ToolbarLink></Toolbar></Case>
      <Case name="WithInput"><Toolbar aria-label="Pages"><ToolbarButton>Go to</ToolbarButton><ToolbarInput aria-label="Page number" /></Toolbar></Case>
      <Case name="WithToggleGroup">
        <Toolbar aria-label="Align"><ToolbarToggleGroup multiple aria-label="Edges"><ToolbarToggle value="left">Left</ToolbarToggle><ToolbarToggle value="center">Center</ToolbarToggle></ToolbarToggleGroup></Toolbar>
      </Case>
      <Case name="Disabled"><Toolbar aria-label="Marks" disabled><ToolbarButton onClick={() => note("Disabled")}>Right</ToolbarButton></Toolbar></Case>
      <Case name="ReadOnly"><Toolbar aria-label="Pages"><ToolbarInput aria-label="Page number" readOnly defaultValue="7" /></Toolbar></Case>
      <Case name="Plain"><Toolbar aria-label="Pages"><ToolbarInput aria-label="Page number" defaultValue="7" /></Toolbar></Case>
    </>
  );
}
