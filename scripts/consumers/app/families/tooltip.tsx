"use client";
import { Button } from "../components/bui/button";
import { Tooltip, TooltipPopup, TooltipProvider, TooltipTrigger } from "../components/bui/tooltip";
import { Case, Given, note, Placed, pressed, root, useHeld } from "../kit";

export default function Page() {
  const [open, change] = useHeld(false);
  return (
    <TooltipProvider delay={0}>
      <Case name="Own"><Tooltip onOpenChange={(open) => note("own", open)}><TooltipTrigger aria-label="Print">P</TooltipTrigger><TooltipPopup ref={root} className="own" onPointerDown={pressed}>Print <i>now</i></TooltipPopup></Tooltip></Case>
      <Given><Tooltip defaultOpen><TooltipTrigger aria-label="Print">P</TooltipTrigger><TooltipPopup>Print</TooltipPopup></Tooltip></Given>
      <Case name="Held"><Tooltip open={open} onOpenChange={change}><TooltipTrigger aria-label="Copy">C</TooltipTrigger><TooltipPopup>Copy</TooltipPopup></Tooltip></Case>
      <Case name="Default"><Tooltip><TooltipTrigger render={<Button variant="soft" />}>Hover me</TooltipTrigger><TooltipPopup arrow>There you go</TooltipPopup></Tooltip></Case>
      <Placed>{(container) => <Tooltip><TooltipTrigger render={<Button />}>Ask</TooltipTrigger><TooltipPopup side="right" sideOffset={14} portal={{ container }}>Here</TooltipPopup></Tooltip>}</Placed>
    </TooltipProvider>
  );
}
