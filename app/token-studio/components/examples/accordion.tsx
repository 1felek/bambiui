"use client";
import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger, type AccordionProps } from "../accordion";

const questions = [
  { id: "what", question: "What is Base UI?", answer: "Unstyled, accessible React components." },
  { id: "code", question: "Will my code change?", answer: "No, you only add class names." },
];

function Questions({ disabledItem, ...root }: AccordionProps<string> & { disabledItem?: string }) {
  return (
    <Accordion defaultValue={["what"]} {...root}>
      {questions.map((item) => (
        <AccordionItem key={item.id} value={item.id} disabled={item.id === disabledItem}>
          <AccordionTrigger>{item.question}</AccordionTrigger>
          <AccordionPanel>{item.answer}</AccordionPanel>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

export const Default = () => <Questions />;

export const Multiple = () => <Questions multiple defaultValue={["what", "code"]} />;

export const AllClosed = () => <Questions defaultValue={[]} />;

export const DisabledItem = () => <Questions disabledItem="code" />;

export const Disabled = () => <Questions disabled />;
