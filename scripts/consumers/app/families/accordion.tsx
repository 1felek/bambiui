"use client";
import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger, type AccordionProps } from "../components/bui/accordion";
import { Case, Given, note, pressed, root, useHeld } from "../kit";

const answers = (
  <>
    <AccordionItem value="what"><AccordionTrigger header={{ render: <h2 /> }}>What is Base UI?</AccordionTrigger><AccordionPanel>Parts <i>without</i> a look.</AccordionPanel></AccordionItem>
    <AccordionItem value="code"><AccordionTrigger>Will my code change?</AccordionTrigger><AccordionPanel>Only its classes.</AccordionPanel></AccordionItem>
  </>
);
const Help = (props: AccordionProps<string>) => <Accordion {...props}>{answers}</Accordion>;

export default function Page() {
  const [open, change] = useHeld(["what"]);
  return (
    <>
      <Case name="Own"><Accordion ref={root} className="own" onPointerDown={pressed} defaultValue={["what"]} onValueChange={(open) => note("own", open)}>{answers}</Accordion></Case>
      <Given><Help defaultValue={["code"]} /></Given>
      <Case name="Held"><Help value={open} onValueChange={change} /></Case>
      <Case name="Default"><Help defaultValue={["what"]} multiple /></Case>
      <Case name="Disabled"><Help disabled defaultValue={["what"]} onValueChange={(open) => note("Disabled", open)} /></Case>
      <Case name="ReadOnly"><Accordion defaultValue={["what"]}><AccordionItem value="what"><AccordionTrigger>What is Base UI?</AccordionTrigger></AccordionItem><AccordionItem value="code"><AccordionTrigger data-readonly="">Will my code change?</AccordionTrigger></AccordionItem></Accordion></Case>
    </>
  );
}
