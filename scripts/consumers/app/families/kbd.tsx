"use client";
import { Kbd, KbdGroup, KbdHidden } from "../components/bui/kbd";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../components/bui/tooltip";
import { Case, pressed, root } from "../kit";

export default function Page() {
  return (
    <>
      <Case name="Own"><p>Press <KbdGroup><Kbd ref={root} className="own" onPointerDown={pressed} size="large" variant="raised"><span aria-hidden="true">⇧</span><KbdHidden>Shift</KbdHidden></Kbd><Kbd>K</Kbd></KbdGroup> to search.</p></Case>
      <Case name="InTooltip"><Tooltip><TooltipTrigger>Find</TooltipTrigger><TooltipPopup>Find <Kbd variant="plain">F</Kbd></TooltipPopup></Tooltip></Case>
    </>
  );
}
