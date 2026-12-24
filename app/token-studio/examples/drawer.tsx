"use client";
import { Drawer } from "@base-ui/react/drawer";

type ShellProps = Omit<Drawer.Root.Props, "children"> & { label: string };

// The swipe direction is also the edge the drawer comes from.
function Shell({ label, ...root }: ShellProps) {
  return (
    <Drawer.Root {...root}>
      <Drawer.Trigger className="bui-button" data-variant="soft">{label}</Drawer.Trigger>
      <Drawer.Portal>
        {root.modal !== false && <Drawer.Backdrop className="bui-drawer-backdrop" />}
        <Drawer.Viewport className="bui-drawer-viewport" data-side={root.swipeDirection ?? "down"}>
          <Drawer.Popup className="bui-drawer-popup">
            <Drawer.Content className="bui-drawer-content">
              <Drawer.Title className="bui-drawer-title">Filters</Drawer.Title>
              <Drawer.Description className="bui-drawer-description">Swipe it away or press Escape to close.</Drawer.Description>
              <div className="bui-drawer-actions">
                <Drawer.Close className="bui-button">Done</Drawer.Close>
              </div>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

export const Default = () => <Shell label="From the right" swipeDirection="right" />;

export const Left = () => <Shell label="From the left" swipeDirection="left" />;

export const Bottom = () => <Shell label="From the bottom" swipeDirection="down" />;

export const Top = () => <Shell label="From the top" swipeDirection="up" />;

export const NonModal = () => <Shell label="Non-modal" swipeDirection="right" modal={false} disablePointerDismissal />;
