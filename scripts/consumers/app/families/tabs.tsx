"use client";
import { Tabs, TabsList, TabsPanel, TabsTab } from "../components/bui/tabs";
import { Case, Given, note, pressed, root, useHeld } from "../kit";

const tabs = <><TabsTab value="general">General</TabsTab><TabsTab value="team">Team</TabsTab><TabsTab value="billing">Billing</TabsTab></>;
const panels = <><TabsPanel value="general">What it is called.</TabsPanel><TabsPanel value="team">Members and their roles.</TabsPanel><TabsPanel value="billing" keepMounted>Paid <i>monthly</i>.</TabsPanel></>;

export default function Page() {
  const [tab, change] = useHeld<unknown>("general");
  return (
    <>
      <Case name="Own"><Tabs ref={root} className="own" onPointerDown={pressed} defaultValue="general" onValueChange={(tab) => note("own", tab)}><TabsList aria-label="Team">{tabs}</TabsList>{panels}</Tabs></Case>
      <Given><Tabs defaultValue="team"><TabsList aria-label="Team">{tabs}</TabsList>{panels}</Tabs></Given>
      <Case name="Held"><Tabs value={tab} onValueChange={change}><TabsList aria-label="Team">{tabs}</TabsList>{panels}</Tabs></Case>
      <Case name="Default"><Tabs defaultValue="general"><TabsList aria-label="Team">{tabs}</TabsList>{panels}</Tabs></Case>
      <Case name="Vertical"><Tabs defaultValue="general" orientation="vertical"><TabsList aria-label="Team">{tabs}</TabsList>{panels}</Tabs></Case>
      <Case name="ActivateOnFocus"><Tabs defaultValue="general"><TabsList aria-label="Team" activateOnFocus>{tabs}</TabsList>{panels}</Tabs></Case>
      <Case name="Disabled"><Tabs defaultValue="a" onValueChange={(tab) => note("Disabled", tab)}><TabsList aria-label="Team"><TabsTab value="a">General</TabsTab><TabsTab value="b" disabled>Team</TabsTab></TabsList></Tabs></Case>
      <Case name="ReadOnly"><Tabs defaultValue="a"><TabsList aria-label="Team"><TabsTab value="a">General</TabsTab><TabsTab value="b" data-readonly="">Team</TabsTab></TabsList></Tabs></Case>
    </>
  );
}
