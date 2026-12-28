"use client";
import { Button } from "../button";
import { Popover, PopoverClose, PopoverDescription, PopoverPopup, PopoverTitle, PopoverTrigger, type PopoverPopupProps } from "../popover";

type ShellProps = Pick<PopoverPopupProps, "side" | "align" | "arrow"> & { label: string; hover?: boolean; close?: boolean; modal?: boolean };

const Shell = ({ label, hover, close, modal, ...popup }: ShellProps) => (
  <Popover modal={modal}>
    <PopoverTrigger openOnHover={hover} render={<Button variant="outline" />}>{label}</PopoverTrigger>
    <PopoverPopup backdrop={modal ? {} : undefined} {...popup}>
      <PopoverTitle>Last release</PopoverTitle>
      <PopoverDescription>Yesterday, three changes.</PopoverDescription>
      {close && <PopoverClose render={<Button variant="soft" />}>Got it</PopoverClose>}
    </PopoverPopup>
  </Popover>
);

export const Default = () => <Shell label="Details" />;

export const WithArrow = () => <Shell label="Arrow" arrow />;

export const Top = () => <Shell label="Top" side="top" />;

export const Right = () => <Shell label="Right" side="right" />;

export const Left = () => <Shell label="Left" side="left" />;

export const AlignedToStart = () => <Shell label="Align start" align="start" />;

export const OpenOnHover = () => <Shell label="Hover" hover />;

export const WithCloseButton = () => <Shell label="Close button" close />;

export const Modal = () => <Shell label="Modal" modal close />;
