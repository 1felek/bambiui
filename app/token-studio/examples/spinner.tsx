"use client";
import { Button } from "@base-ui/react/button";

// The ring is decoration. The text next to it, or hidden text like here, says what is happening.
export const Default = () => (
  <span className="bui-spinner-status" role="status">
    <span className="bui-spinner" aria-hidden="true" />
    <span className="bui-spinner-hidden">Loading</span>
  </span>
);

export const Small = () => (
  <span className="bui-spinner-status" role="status">
    <span className="bui-spinner" data-size="small" aria-hidden="true" />
    <span className="bui-spinner-hidden">Loading</span>
  </span>
);

export const Large = () => (
  <span className="bui-spinner-status" role="status">
    <span className="bui-spinner" data-size="large" aria-hidden="true" />
    <span className="bui-spinner-hidden">Loading</span>
  </span>
);

export const WithLabel = () => (
  <span className="bui-spinner-status" role="status">
    <span className="bui-spinner" data-size="small" aria-hidden="true" />
    Loading invoices
  </span>
);

export const LabelBelow = () => (
  <div className="bui-spinner-status" data-orientation="vertical" role="status">
    <span className="bui-spinner" data-size="large" aria-hidden="true" />
    Preparing your export
  </div>
);

// Takes the color of the text around it.
export const CurrentColor = () => (
  <span className="bui-spinner-status" role="status" style={{ color: "var(--bui-color-danger)" }}>
    <span className="bui-spinner" data-size="small" data-tone="current" aria-hidden="true" />
    Reconnecting
  </span>
);

export const InButton = () => (
  <Button className="bui-button" disabled focusableWhenDisabled>
    <span className="bui-spinner" data-size="small" data-tone="current" aria-hidden="true" />
    Saving
  </Button>
);

export const InOutlineButton = () => (
  <Button className="bui-button" data-variant="outline" disabled focusableWhenDisabled>
    <span className="bui-spinner" data-size="small" data-tone="current" aria-hidden="true" />
    Checking
  </Button>
);
