"use client";
import { Button } from "../components/bui/button";
import { Popover, PopoverClose, PopoverDescription, PopoverPopup, PopoverTitle, PopoverTrigger } from "../components/bui/popover";
import { Case, Given, note, Placed, pressed, root, useHeld } from "../kit";

export default function Page() {
  const [open, change] = useHeld(false);
  return (
    <>
      <Case name="Own"><Popover onOpenChange={(open) => note("own", open)}><PopoverTrigger>Weather</PopoverTrigger><PopoverPopup ref={root} className="own" onPointerDown={pressed} arrow><PopoverTitle>Sunny</PopoverTitle><PopoverDescription>All <i>day</i>.</PopoverDescription></PopoverPopup></Popover></Case>
      <Given><Popover defaultOpen><PopoverTrigger>Weather</PopoverTrigger><PopoverPopup><PopoverTitle>Sunny</PopoverTitle></PopoverPopup></Popover></Given>
      <Case name="Held"><Popover open={open} onOpenChange={change}><PopoverTrigger>Wind</PopoverTrigger><PopoverPopup><PopoverTitle>Calm</PopoverTitle></PopoverPopup></Popover></Case>
      <Case name="WithCloseButton"><Popover><PopoverTrigger render={<Button />}>Close button</PopoverTrigger><PopoverPopup><PopoverTitle>New here</PopoverTitle><PopoverClose>Got it</PopoverClose></PopoverPopup></Popover></Case>
      <Placed>{(container) => <Popover><PopoverTrigger render={<Button />}>Ask</PopoverTrigger><PopoverPopup side="right" sideOffset={14} portal={{ container }}><PopoverTitle>Here</PopoverTitle></PopoverPopup></Popover>}</Placed>
    </>
  );
}
