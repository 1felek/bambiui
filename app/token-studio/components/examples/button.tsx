"use client";
import { Button } from "../button";

export const Default = () => <Button>Save changes</Button>;

export const Soft = () => <Button variant="soft">Share</Button>;

export const Outline = () => <Button variant="outline">Cancel</Button>;

export const Ghost = () => <Button variant="ghost">Skip</Button>;

export const Disabled = () => <Button disabled>Save changes</Button>;

// Stays in the tab order while it is disabled, so focus is not lost during loading.
export const FocusableWhenDisabled = () => (
  <Button disabled focusableWhenDisabled>Saving</Button>
);

export const RenderedAsDiv = () => (
  <Button variant="outline" nativeButton={false} render={<div />}>Custom element</Button>
);
