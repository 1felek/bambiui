"use client";
import { PreviewCard, PreviewCardDescription, PreviewCardPopup, PreviewCardTitle, PreviewCardTrigger } from "../components/bui/preview-card";
import { Case, Given, note, Placed, pressed, root, useHeld } from "../kit";

export default function Page() {
  const [open, change] = useHeld(false);
  return (
    <>
      <Case name="Own"><PreviewCard onOpenChange={(open) => note("own", open)}><PreviewCardTrigger href="#hills">Hills</PreviewCardTrigger><PreviewCardPopup ref={root} className="own" onPointerDown={pressed}><PreviewCardTitle>The hills</PreviewCardTitle><PreviewCardDescription>14 km of <i>paths</i>.</PreviewCardDescription></PreviewCardPopup></PreviewCard></Case>
      <Given><PreviewCard defaultOpen><PreviewCardTrigger href="#hills">Hills</PreviewCardTrigger><PreviewCardPopup><PreviewCardTitle>The hills</PreviewCardTitle></PreviewCardPopup></PreviewCard></Given>
      <Case name="Held"><PreviewCard open={open} onOpenChange={change}><PreviewCardTrigger href="#lake">Lake</PreviewCardTrigger><PreviewCardPopup><PreviewCardTitle>The lake</PreviewCardTitle></PreviewCardPopup></PreviewCard></Case>
      <Case name="Default"><p>Made with <PreviewCard><PreviewCardTrigger href="#base">Base UI</PreviewCardTrigger><PreviewCardPopup><PreviewCardTitle>Base</PreviewCardTitle></PreviewCardPopup></PreviewCard>.</p></Case>
      <Case name="Disabled"><PreviewCard><PreviewCardTrigger href="#hills" aria-disabled="true">Hills</PreviewCardTrigger></PreviewCard></Case>
      <Case name="ReadOnly"><PreviewCard><PreviewCardTrigger href="#hills" data-readonly="">Hills</PreviewCardTrigger></PreviewCard></Case>
      <Placed>{(container) => <PreviewCard><PreviewCardTrigger href="#sea">Sea</PreviewCardTrigger><PreviewCardPopup side="right" sideOffset={14} portal={{ container }}><PreviewCardTitle>The sea</PreviewCardTitle></PreviewCardPopup></PreviewCard>}</Placed>
    </>
  );
}
