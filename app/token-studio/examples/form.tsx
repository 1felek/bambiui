"use client";
import { Button } from "@base-ui/react/button";
import { Field } from "@base-ui/react/field";
import { Form } from "@base-ui/react/form";

export function Default() {
  return (
    <Form className="bui-form" onFormSubmit={() => {}}>
      <Field.Root className="bui-field" name="url">
        <Field.Label className="bui-field-label">Website</Field.Label>
        <Field.Control className="bui-input" type="url" required placeholder="https://" />
        <Field.Error className="bui-field-error" />
      </Field.Root>
      <Button className="bui-button" type="submit">Submit</Button>
    </Form>
  );
}

// Errors that came back from your server, by field name.
export const ServerErrors = () => (
  <Form className="bui-form" errors={{ slug: "This address is taken." }}>
    <Field.Root className="bui-field" name="slug">
      <Field.Label className="bui-field-label">Address</Field.Label>
      <Field.Control className="bui-input" defaultValue="forest" />
      <Field.Error className="bui-field-error" />
    </Field.Root>
    <Button className="bui-button" type="submit">Create</Button>
  </Form>
);

export const ValidateOnChange = () => (
  <Form className="bui-form" validationMode="onChange">
    <Field.Root className="bui-field" name="code">
      <Field.Label className="bui-field-label">Code, at least 4 letters</Field.Label>
      <Field.Control className="bui-input" minLength={4} required />
      <Field.Error className="bui-field-error" />
    </Field.Root>
  </Form>
);
