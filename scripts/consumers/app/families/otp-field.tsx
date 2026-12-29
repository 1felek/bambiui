"use client";
import { Field, FieldLabel } from "../components/bui/field";
import { OTPField, OTPFieldInput, OTPFieldSeparator, type OTPFieldProps } from "../components/bui/otp-field";
import { Case, Given, note, pressed, root, useHeld } from "../kit";

const Code = ({ invalid, ...props }: Omit<OTPFieldProps, "length" | "children"> & { invalid?: boolean }) => (
  <Field invalid={invalid ?? false}>
    <FieldLabel>Verification code</FieldLabel>
    <OTPField length={4} {...props}>
      <OTPFieldInput /><OTPFieldInput aria-label="Character 2 of 4" /><OTPFieldInput aria-label="Character 3 of 4" /><OTPFieldInput aria-label="Character 4 of 4" />
    </OTPField>
  </Field>
);

export default function Page() {
  const [code, change] = useHeld("");
  return (
    <>
      <Case name="Own">
        <OTPField ref={root} className="own" onPointerDown={pressed} length={2} onValueChange={(code) => note("own", code)} onValueComplete={(code) => note("complete", code)}>
          <OTPFieldInput aria-label="Gate" /><OTPFieldSeparator>/</OTPFieldSeparator><OTPFieldInput aria-label="Row" />
        </OTPField>
      </Case>
      <Given><Code defaultValue="1" /></Given>
      <Case name="Held"><Code value={code} onValueChange={change} /></Case>
      <Case name="FourDigits"><Code /></Case>
      <Case name="Plain"><Code defaultValue="12" /></Case>
      <Case name="Disabled"><Code disabled defaultValue="12" onValueChange={(code) => note("Disabled", code)} /></Case>
      <Case name="ReadOnly"><Code readOnly defaultValue="12" onValueChange={(code) => note("ReadOnly", code)} /></Case>
      <Case name="Invalid"><Code invalid defaultValue="12" /></Case>
    </>
  );
}
