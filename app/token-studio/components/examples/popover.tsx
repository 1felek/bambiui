"use client";
import { Popover } from "@base-ui/react/popover";

type ShellProps = Popover.Positioner.Props & { label: string; arrow?: boolean; hover?: boolean; close?: boolean; modal?: boolean };

function Shell({ label, arrow, hover, close, modal, ...position }: ShellProps) {
  return (
    <Popover.Root modal={modal}>
      <Popover.Trigger className="bui-button" data-variant="outline" openOnHover={hover}>{label}</Popover.Trigger>
      <Popover.Portal>
        {modal && <Popover.Backdrop className="bui-popover-backdrop" />}
        <Popover.Positioner className="bui-positioner" sideOffset={arrow ? 12 : 8} {...position}>
          <Popover.Popup className="bui-popover-popup">
            {arrow && <Popover.Arrow className="bui-popover-arrow" />}
            <Popover.Title className="bui-popover-title">Last release</Popover.Title>
            <Popover.Description className="bui-popover-description">Yesterday, three changes.</Popover.Description>
            {close && <Popover.Close className="bui-button bui-popover-close" data-variant="soft">Got it</Popover.Close>}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

export const Default = () => <Shell label="Details" />;

export const WithArrow = () => <Shell label="Arrow" arrow />;

export const Top = () => <Shell label="Top" side="top" />;

export const Right = () => <Shell label="Right" side="right" />;

export const Left = () => <Shell label="Left" side="left" />;

export const AlignedToStart = () => <Shell label="Align start" align="start" />;

export const OpenOnHover = () => <Shell label="Hover" hover />;

export const WithCloseButton = () => <Shell label="Close button" close />;

export const Modal = () => <Shell label="Modal" modal close />;
