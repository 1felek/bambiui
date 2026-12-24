"use client";
import { Accordion } from "@base-ui/react/accordion";

const questions = [
  { id: "what", question: "What is Base UI?", answer: "Unstyled, accessible React components." },
  { id: "code", question: "Will my code change?", answer: "No, you only add class names." },
];

function Questions({ disabledItem, ...root }: Accordion.Root.Props<string> & { disabledItem?: string }) {
  return (
    <Accordion.Root className="bui-accordion" defaultValue={["what"]} {...root}>
      {questions.map((item) => (
        <Accordion.Item key={item.id} className="bui-accordion-item" value={item.id} disabled={item.id === disabledItem}>
          <Accordion.Header className="bui-accordion-header">
            <Accordion.Trigger className="bui-accordion-trigger">
              {item.question}
              <span className="bui-accordion-icon">
                <Chevron />
              </span>
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel className="bui-accordion-panel">
            <div className="bui-accordion-content">{item.answer}</div>
          </Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}

export const Default = () => <Questions />;

export const Multiple = () => <Questions multiple defaultValue={["what", "code"]} />;

export const AllClosed = () => <Questions defaultValue={[]} />;

export const DisabledItem = () => <Questions disabledItem="code" />;

export const Disabled = () => <Questions disabled />;

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}
