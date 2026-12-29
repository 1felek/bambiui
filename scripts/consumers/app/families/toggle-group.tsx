"use client";
import { ToggleGroup, ToggleGroupItem, type ToggleGroupProps } from "../components/bui/toggle-group";
import { Case, Given, note, pressed, root, useHeld } from "../kit";

const views = (
  <>
    <ToggleGroupItem value="list">List</ToggleGroupItem>
    <ToggleGroupItem value="grid">Grid</ToggleGroupItem>
    <ToggleGroupItem value="map">Map</ToggleGroupItem>
  </>
);
const Views = (props: ToggleGroupProps) => <ToggleGroup aria-label="Show as" {...props}>{views}</ToggleGroup>;

export default function Page() {
  const [shown, change] = useHeld(["list"]);
  return (
    <>
      <Case name="Own"><ToggleGroup ref={root} className="own" onPointerDown={pressed} aria-label="Show as" defaultValue={["list"]} onValueChange={(shown) => note("own", shown)}>{views}</ToggleGroup></Case>
      <Given><Views defaultValue={["grid"]} /></Given>
      <Case name="Held"><Views value={shown} onValueChange={change} /></Case>
      <Case name="Default"><Views multiple /></Case>
      <Case name="Vertical"><Views orientation="vertical" /></Case>
      <Case name="Disabled"><Views disabled defaultValue={["list"]} onValueChange={(views) => note("Disabled", views)} /></Case>
      <Case name="ReadOnly"><ToggleGroup aria-label="Show as"><ToggleGroupItem value="list">List</ToggleGroupItem><ToggleGroupItem value="grid" data-readonly="">Grid</ToggleGroupItem></ToggleGroup></Case>
    </>
  );
}
