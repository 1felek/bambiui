"use client";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "../components/bui/collapsible";
import { Case, Given, note, pressed, root, useHeld } from "../kit";

export default function Page() {
  const [open, change] = useHeld(false);
  return (
    <>
      <Case name="Own"><Collapsible ref={root} className="own" onPointerDown={pressed} onOpenChange={(open) => note("own", open)}><CollapsibleTrigger>More</CollapsibleTrigger><CollapsiblePanel>The <i>small print</i>.</CollapsiblePanel></Collapsible></Case>
      <Given><Collapsible defaultOpen><CollapsibleTrigger>More</CollapsibleTrigger><CollapsiblePanel>The rest.</CollapsiblePanel></Collapsible></Given>
      <Case name="Held"><Collapsible open={open} onOpenChange={change}><CollapsibleTrigger>More</CollapsibleTrigger><CollapsiblePanel>The rest.</CollapsiblePanel></Collapsible></Case>
      <Case name="Closed"><Collapsible><CollapsibleTrigger>Recovery keys</CollapsibleTrigger><CollapsiblePanel>Write them down.</CollapsiblePanel></Collapsible></Case>
      <Case name="Disabled"><Collapsible disabled onOpenChange={(open) => note("Disabled", open)}><CollapsibleTrigger>More</CollapsibleTrigger><CollapsiblePanel>The rest.</CollapsiblePanel></Collapsible></Case>
      <Case name="ReadOnly"><Collapsible><CollapsibleTrigger data-readonly="">More</CollapsibleTrigger></Collapsible></Case>
    </>
  );
}
