"use client";
import { Button } from "../button";
import { Drawer, DrawerActions, DrawerClose, DrawerDescription, DrawerPopup, DrawerTitle, DrawerTrigger, type DrawerProps } from "../drawer";

type ShellProps = Omit<DrawerProps, "children"> & { label: string };

// The swipe direction is also the edge the drawer comes from.
const Shell = ({ label, ...root }: ShellProps) => (
  <Drawer {...root}>
    <DrawerTrigger render={<Button variant="soft" />}>{label}</DrawerTrigger>
    <DrawerPopup backdrop={root.modal === false ? false : undefined}>
      <DrawerTitle>Filters</DrawerTitle>
      <DrawerDescription>Swipe it away or press Escape to close.</DrawerDescription>
      <DrawerActions>
        <DrawerClose render={<Button />}>Done</DrawerClose>
      </DrawerActions>
    </DrawerPopup>
  </Drawer>
);

export const Default = () => <Shell label="From the right" swipeDirection="right" />;

export const Left = () => <Shell label="From the left" swipeDirection="left" />;

export const Bottom = () => <Shell label="From the bottom" swipeDirection="down" />;

export const Top = () => <Shell label="From the top" swipeDirection="up" />;

export const NonModal = () => <Shell label="Non-modal" swipeDirection="right" modal={false} disablePointerDismissal />;
