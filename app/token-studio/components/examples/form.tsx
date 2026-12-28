"use client";
import { Button } from "../button";
import { Field, FieldControl, FieldError, FieldLabel } from "../field";
import { Form } from "../form";

export function Default() {
  return (
    <Form onFormSubmit={() => {}}>
      <Field name="url">
        <FieldLabel>Website</FieldLabel>
        <FieldControl type="url" required placeholder="https://" />
        <FieldError />
      </Field>
      <Button type="submit">Submit</Button>
    </Form>
  );
}

// Errors that came back from your server, by field name.
export const ServerErrors = () => (
  <Form errors={{ slug: "This address is taken." }}>
    <Field name="slug">
      <FieldLabel>Address</FieldLabel>
      <FieldControl defaultValue="forest" />
      <FieldError />
    </Field>
    <Button type="submit">Create</Button>
  </Form>
);

export const ValidateOnChange = () => (
  <Form validationMode="onChange">
    <Field name="code">
      <FieldLabel>Code, at least 4 letters</FieldLabel>
      <FieldControl minLength={4} required />
      <FieldError />
    </Field>
  </Form>
);
