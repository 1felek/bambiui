"use client";
import { Collapsible } from "@base-ui/react/collapsible";

function Keys(props: Collapsible.Root.Props) {
  return (
    <Collapsible.Root className="bui-collapsible" {...props}>
      <Collapsible.Trigger className="bui-collapsible-trigger">
        Recovery keys
        <span className="bui-collapsible-icon">
          <Chevron />
        </span>
      </Collapsible.Trigger>
      <Collapsible.Panel className="bui-collapsible-panel">
        <div className="bui-collapsible-content">Store these somewhere safe.</div>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}

export const Default = () => <Keys defaultOpen />;

export const Closed = () => <Keys />;

export const Disabled = () => <Keys disabled />;

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}
