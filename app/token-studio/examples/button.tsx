"use client";
import { Button } from "@base-ui/react/button";

export const Default = () => <Button className="bui-button">Save changes</Button>;

export const Soft = () => <Button className="bui-button" data-variant="soft">Share</Button>;

export const Outline = () => <Button className="bui-button" data-variant="outline">Cancel</Button>;

export const Ghost = () => <Button className="bui-button" data-variant="ghost">Skip</Button>;

export const Disabled = () => <Button className="bui-button" disabled>Save changes</Button>;

// Stays in the tab order while it is disabled, so focus is not lost during loading.
export const FocusableWhenDisabled = () => (
  <Button className="bui-button" disabled focusableWhenDisabled>Saving</Button>
);

export const RenderedAsDiv = () => (
  <Button className="bui-button" data-variant="outline" nativeButton={false} render={<div />}>Custom element</Button>
);
