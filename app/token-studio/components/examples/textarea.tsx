"use client";
import * as React from "react";
import { Field, FieldDescription, FieldError, FieldLabel } from "../field";
import { Textarea, TextareaCount, TextareaFooter } from "../textarea";

export const Default = () => <Textarea placeholder="Write a note" aria-label="Note" />;

export const Filled = () => <Textarea defaultValue="Order oak for the stairs and ask about delivery." aria-label="Note" />;

// Grows with its text up to a limit. Browsers without field-sizing keep the smallest height and scroll.
export const GrowsWithText = () => (
  <Textarea autosize defaultValue={"Bring to the site:\n- drawings\n- tape measure\n- paint samples\n- keys"} aria-label="Checklist" />
);

export const NotResizable = () => <Textarea resize="none" placeholder="Write a note" aria-label="Note" />;

export const ReadOnly = () => <Textarea readOnly defaultValue="Signed on December 3 by both sides." aria-label="Contract note" />;

export const Disabled = () => <Textarea disabled defaultValue="Comments are closed." aria-label="Comment" />;

export const WithLabel = () => (
  <Field>
    <FieldLabel>Delivery notes</FieldLabel>
    <Textarea placeholder="Gate code, floor, best time" />
    <FieldDescription>The driver sees this text.</FieldDescription>
  </Field>
);

export const Invalid = () => (
  <Field invalid>
    <FieldLabel>Reason</FieldLabel>
    <Textarea defaultValue="Late" />
    <FieldError match>Write at least one sentence.</FieldError>
  </Field>
);

export function CharacterCount() {
  const limit = 80;
  const [text, setText] = React.useState("Two days in the hills, with a map, huts and a packing list for early spring walks.");
  const over = text.length > limit;
  return (
    <Field invalid={over}>
      <FieldLabel>Summary</FieldLabel>
      <Textarea value={text} onValueChange={setText} />
      <TextareaFooter>
        <FieldError match={over}>Shorten the summary.</FieldError>
        <TextareaCount over={over}>{text.length} of {limit}</TextareaCount>
      </TextareaFooter>
    </Field>
  );
}
