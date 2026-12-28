"use client";
import { Tabs, TabsList, TabsPanel, TabsTab, type TabsProps } from "../tabs";

function Settings({ disabled, activateOnFocus, ...root }: TabsProps & { disabled?: string; activateOnFocus?: boolean }) {
  return (
    <Tabs defaultValue="general" {...root}>
      <TabsList aria-label="Project settings" activateOnFocus={activateOnFocus}>
        <TabsTab value="general">General</TabsTab>
        <TabsTab value="team" disabled={disabled === "team"}>Team</TabsTab>
        <TabsTab value="billing">Billing</TabsTab>
      </TabsList>
      <TabsPanel value="general">Project name and region.</TabsPanel>
      <TabsPanel value="team">Members and their roles.</TabsPanel>
      <TabsPanel value="billing">Plan and payment history.</TabsPanel>
    </Tabs>
  );
}

export const Default = () => <Settings />;

export const Vertical = () => <Settings orientation="vertical" />;

export const DisabledTab = () => <Settings disabled="team" />;

// Arrow keys change the panel right away, without pressing Enter.
export const ActivateOnFocus = () => <Settings activateOnFocus />;
