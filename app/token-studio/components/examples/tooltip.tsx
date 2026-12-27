"use client";
import type * as React from "react";
import { Button } from "../button";
import { Tooltip, TooltipPopup, TooltipProvider, TooltipTrigger, type TooltipPopupProps } from "../tooltip";

type HintProps = Omit<React.ComponentProps<typeof Tooltip>, "children"> & Pick<TooltipPopupProps, "arrow" | "side"> & { label: string };

const Hint = ({ label, arrow, side, ...root }: HintProps) => (
  <TooltipProvider>
    <Tooltip {...root}>
      <TooltipTrigger render={<Button variant="ghost" />}>{label}</TooltipTrigger>
      <TooltipPopup arrow={arrow} side={side}>A short hint</TooltipPopup>
    </Tooltip>
  </TooltipProvider>
);

export const Default = () => <Hint label="Hover me" />;

export const WithArrow = () => <Hint label="Arrow" arrow />;

export const Bottom = () => <Hint label="Bottom" side="bottom" />;

export const Right = () => <Hint label="Right" side="right" />;

export const Left = () => <Hint label="Left" side="left" />;

export const FollowsCursor = () => <Hint label="Follows the cursor" trackCursorAxis="x" />;

export const Disabled = () => <Hint label="No tooltip" disabled />;
