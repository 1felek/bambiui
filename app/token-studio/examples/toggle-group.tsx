"use client";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";

function Views(props: ToggleGroup.Props<string>) {
  return (
    <ToggleGroup className="bui-toggle-group" defaultValue={["list"]} aria-label="View" {...props}>
      <Toggle className="bui-toggle-group-item" value="list">List</Toggle>
      <Toggle className="bui-toggle-group-item" value="grid">Grid</Toggle>
      <Toggle className="bui-toggle-group-item" value="map">Map</Toggle>
    </ToggleGroup>
  );
}

export const Default = () => <Views />;

export const Multiple = () => <Views multiple defaultValue={["list", "map"]} />;

export const Vertical = () => <Views orientation="vertical" />;

export const Disabled = () => <Views disabled />;

export const DisabledItem = () => (
  <ToggleGroup className="bui-toggle-group" defaultValue={["day"]} aria-label="Range">
    <Toggle className="bui-toggle-group-item" value="day">Day</Toggle>
    <Toggle className="bui-toggle-group-item" value="week" disabled>Week</Toggle>
  </ToggleGroup>
);
