"use client";
import { Tooltip } from "@base-ui/react/tooltip";

type ShellProps = Omit<Tooltip.Root.Props, "children"> & { label: string; arrow?: boolean; position?: Tooltip.Positioner.Props };

function Shell({ label, arrow, position, ...root }: ShellProps) {
  return (
    <Tooltip.Provider>
      <Tooltip.Root {...root}>
        <Tooltip.Trigger className="bui-button" data-variant="ghost">{label}</Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Positioner className="bui-positioner" sideOffset={arrow ? 10 : 8} {...position}>
            <Tooltip.Popup className="bui-tooltip-popup">
              {arrow && <Tooltip.Arrow className="bui-tooltip-arrow" />}
              A short hint
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}

export const Default = () => <Shell label="Hover me" />;

export const WithArrow = () => <Shell label="Arrow" arrow />;

export const Bottom = () => <Shell label="Bottom" position={{ side: "bottom" }} />;

export const Right = () => <Shell label="Right" position={{ side: "right" }} />;

export const Left = () => <Shell label="Left" position={{ side: "left" }} />;

export const FollowsCursor = () => <Shell label="Follows the cursor" trackCursorAxis="x" />;

export const Disabled = () => <Shell label="No tooltip" disabled />;
