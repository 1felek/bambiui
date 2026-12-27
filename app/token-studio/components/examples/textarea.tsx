"use client";
import * as React from "react";
import { Field } from "@base-ui/react/field";

export const Default = () => <textarea className="bui-input bui-textarea" placeholder="Write a note" aria-label="Note" />;

export const Filled = () => <textarea className="bui-input bui-textarea" defaultValue="Order oak for the stairs and ask about delivery." aria-label="Note" />;

// Grows with its text up to a limit. Browsers without field-sizing keep the smallest height and scroll.
export const GrowsWithText = () => (
  <textarea className="bui-input bui-textarea" data-autosize="" defaultValue={"Bring to the site:\n- drawings\n- tape measure\n- paint samples\n- keys"} aria-label="Checklist" />
);

export const NotResizable = () => <textarea className="bui-input bui-textarea" data-resize="none" placeholder="Write a note" aria-label="Note" />;

export const ReadOnly = () => <textarea className="bui-input bui-textarea" readOnly defaultValue="Signed on December 3 by both sides." aria-label="Contract note" />;

export const Disabled = () => <textarea className="bui-input bui-textarea" disabled defaultValue="Comments are closed." aria-label="Comment" />;

export const WithLabel = () => (
  <Field.Root className="bui-field">
    <Field.Label className="bui-field-label">Delivery notes</Field.Label>
    <Field.Control className="bui-input bui-textarea" render={<textarea />} placeholder="Gate code, floor, best time" />
    <Field.Description className="bui-field-description">The driver sees this text.</Field.Description>
  </Field.Root>
);

export const Invalid = () => (
  <Field.Root className="bui-field" invalid>
    <Field.Label className="bui-field-label">Reason</Field.Label>
    <Field.Control className="bui-input bui-textarea" render={<textarea />} defaultValue="Late" />
    <Field.Error className="bui-field-error" match>Write at least one sentence.</Field.Error>
  </Field.Root>
);

export function CharacterCount() {
  const limit = 80;
  const [text, setText] = React.useState("Two days in the hills, with a map, huts and a packing list for early spring walks.");
  const over = text.length > limit;
  return (
    <Field.Root className="bui-field" invalid={over}>
      <Field.Label className="bui-field-label">Summary</Field.Label>
      <Field.Control className="bui-input bui-textarea" render={<textarea />} value={text} onValueChange={setText} />
      <div className="bui-textarea-footer">
        <Field.Error className="bui-field-error" match={over}>Shorten the summary.</Field.Error>
        <Field.Description className="bui-textarea-count" data-over={over ? "" : undefined}>{text.length} of {limit}</Field.Description>
      </div>
    </Field.Root>
  );
}
