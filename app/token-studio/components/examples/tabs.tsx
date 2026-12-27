"use client";
import { Tabs } from "@base-ui/react/tabs";

function Settings({ disabled, activateOnFocus, ...root }: Tabs.Root.Props & { disabled?: string; activateOnFocus?: boolean }) {
  return (
    <Tabs.Root className="bui-tabs" defaultValue="general" {...root}>
      <Tabs.List className="bui-tabs-list" aria-label="Project settings" activateOnFocus={activateOnFocus}>
        <Tabs.Tab className="bui-tabs-tab" value="general">General</Tabs.Tab>
        <Tabs.Tab className="bui-tabs-tab" value="team" disabled={disabled === "team"}>Team</Tabs.Tab>
        <Tabs.Tab className="bui-tabs-tab" value="billing">Billing</Tabs.Tab>
        <Tabs.Indicator className="bui-tabs-indicator" />
      </Tabs.List>
      <Tabs.Panel className="bui-tabs-panel" value="general">Project name and region.</Tabs.Panel>
      <Tabs.Panel className="bui-tabs-panel" value="team">Members and their roles.</Tabs.Panel>
      <Tabs.Panel className="bui-tabs-panel" value="billing">Plan and payment history.</Tabs.Panel>
    </Tabs.Root>
  );
}

export const Default = () => <Settings />;

export const Vertical = () => <Settings orientation="vertical" />;

export const DisabledTab = () => <Settings disabled="team" />;

// Arrow keys change the panel right away, without pressing Enter.
export const ActivateOnFocus = () => <Settings activateOnFocus />;
