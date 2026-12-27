"use client";
import { Button } from "../button";
import { Spinner, SpinnerHidden, SpinnerStatus } from "../spinner";

// The ring is decoration. The text next to it, or hidden text like here, says what is happening.
export const Default = () => <SpinnerStatus><Spinner /><SpinnerHidden>Loading</SpinnerHidden></SpinnerStatus>;

export const Small = () => <SpinnerStatus><Spinner size="small" /><SpinnerHidden>Loading</SpinnerHidden></SpinnerStatus>;

export const Large = () => <SpinnerStatus><Spinner size="large" /><SpinnerHidden>Loading</SpinnerHidden></SpinnerStatus>;

export const WithLabel = () => <SpinnerStatus><Spinner size="small" />Loading invoices</SpinnerStatus>;

export const LabelBelow = () => (
  <SpinnerStatus orientation="vertical"><Spinner size="large" />Preparing your export</SpinnerStatus>
);

// Takes the color of the text around it.
export const CurrentColor = () => (
  <SpinnerStatus style={{ color: "var(--bui-color-danger)" }}><Spinner size="small" tone="current" />Reconnecting</SpinnerStatus>
);

export const InButton = () => <Button disabled focusableWhenDisabled><Spinner size="small" tone="current" />Saving</Button>;

export const InOutlineButton = () => (
  <Button variant="outline" disabled focusableWhenDisabled><Spinner size="small" tone="current" />Checking</Button>
);
