"use client";
import { ToggleGroup, ToggleGroupItem, type ToggleGroupProps } from "../toggle-group";

function Views(props: ToggleGroupProps) {
  return (
    <ToggleGroup defaultValue={["list"]} aria-label="View" {...props}>
      <ToggleGroupItem value="list">List</ToggleGroupItem>
      <ToggleGroupItem value="grid">Grid</ToggleGroupItem>
      <ToggleGroupItem value="map">Map</ToggleGroupItem>
    </ToggleGroup>
  );
}

export const Default = () => <Views />;

export const Multiple = () => <Views multiple defaultValue={["list", "map"]} />;

export const Vertical = () => <Views orientation="vertical" />;

export const Disabled = () => <Views disabled />;

export const DisabledItem = () => (
  <ToggleGroup defaultValue={["day"]} aria-label="Range">
    <ToggleGroupItem value="day">Day</ToggleGroupItem>
    <ToggleGroupItem value="week" disabled>Week</ToggleGroupItem>
  </ToggleGroup>
);
