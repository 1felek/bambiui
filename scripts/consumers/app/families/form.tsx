"use client";
import * as React from "react";
import { Button } from "../components/bui/button";
import { Field, FieldControl, FieldError, FieldLabel } from "../components/bui/field";
import { Form } from "../components/bui/form";
import { Case, note, pressed, root } from "../kit";

/** A server that has the address already. */
function Address() {
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  return (
    <Form<{ address: string }> ref={root} className="own" onPointerDown={pressed} errors={errors} onFormSubmit={(values) => { note("own", values); setErrors({ address: `${values.address} is taken.` }); }}>
      <Field name="address"><FieldLabel>Address</FieldLabel><FieldControl defaultValue="forest" /><FieldError /></Field>
      <Button type="submit" variant="soft">Check</Button>
    </Form>
  );
}

export default function Page() {
  return (
    <>
      <Case name="Own"><Address /></Case>
      <Case name="Default">
        <Form onFormSubmit={(values) => note("form", values)}>
          <Field name="site"><FieldLabel>Website</FieldLabel><FieldControl type="url" required /><FieldError /></Field>
          <Button type="submit">Submit</Button>
        </Form>
      </Case>
    </>
  );
}
