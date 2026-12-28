"use client";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger, type CollapsibleProps } from "../collapsible";

function Keys(props: CollapsibleProps) {
  return (
    <Collapsible {...props}>
      <CollapsibleTrigger>Recovery keys</CollapsibleTrigger>
      <CollapsiblePanel>Store these somewhere safe.</CollapsiblePanel>
    </Collapsible>
  );
}

export const Default = () => <Keys defaultOpen />;

export const Closed = () => <Keys />;

export const Disabled = () => <Keys disabled />;
