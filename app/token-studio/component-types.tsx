/* How an app uses the components, checked by tsc and by components.test.mjs, never run. Each `@ts-expect-error` has to be an error. */
import * as React from "react";
import { Field as BaseField } from "@base-ui/react/field";
import { Menu } from "@base-ui/react/menu";
import { Button, type ButtonProps } from "./components/button";
import { cx } from "./components/cx";
import { Field, FieldControl, FieldDescription, FieldError, FieldItem, FieldLabel, type FieldDescriptionProps, type FieldErrorProps, type FieldLabelProps, type FieldProps } from "./components/field";
import { Input, type InputProps } from "./components/input";

export const text: string = cx("bui-button", undefined);

export function Buttons({ variant, className }: { variant: ButtonProps["variant"]; className?: string | undefined }) {
  const element = React.useRef<HTMLElement>(null), native = React.useRef<HTMLButtonElement>(null), box = React.useRef<HTMLDivElement>(null);
  return (
    <>
      <Button>Save</Button>
      <Button variant={variant} className={className}>Save</Button>
      <Button variant="soft" />
      <Button variant="outline" />
      <Button variant="ghost" />
      <Button ref={element} />
      <Button ref={native} />
      <Button ref={(button: HTMLButtonElement | null) => button?.click()} />
      <Button ref={box} nativeButton={false} render={<div />} />
      <Button render={(props, state) => <button {...props} hidden={state.disabled} />} />
      <Button className={(state) => (state.disabled ? "off" : undefined)} style={(state) => ({ opacity: state.disabled ? 0.5 : 1 })} />
      <Button type="submit" name="action" value="save" disabled focusableWhenDisabled aria-label="Save" data-own="1" style={{ marginTop: 4 }} />
      <Button onClick={(event) => { event.preventBaseUIHandler(); event.currentTarget.blur(); }} />
      <Menu.Trigger render={<Button variant="soft" />}>Open</Menu.Trigger>
      {/* @ts-expect-error a value that the CSS does not have */}
      <Button variant="sotf" />
      {/* @ts-expect-error the filled button has no name: leave variant out */}
      <Button variant="solid" />
      {/* @ts-expect-error only buttons in a group have it */}
      <Button iconOnly />
      {/* @ts-expect-error no such prop */}
      <Button size="small" />
      {/* @ts-expect-error the state has no such field */}
      <Button className={(state) => state.pressed} />
    </>
  );
}

export function Inputs() {
  const [value, setValue] = React.useState("");
  const element = React.useRef<HTMLElement>(null), native = React.useRef<HTMLInputElement>(null);
  return (
    <>
      <Input value={value} onValueChange={setValue} aria-label="Search" />
      <Input defaultValue="Forest house" onValueChange={(next, details) => { if (next === "") details.cancel(); details.event.preventDefault(); }} />
      <Input onChange={(event) => setValue(event.target.value)} onKeyDown={(event) => event.key} />
      <Input ref={element} />
      <Input ref={native} />
      <Input ref={(input: HTMLInputElement | null) => input?.select()} />
      <Input type="number" min={1} required readOnly disabled name="amount" autoComplete="off" placeholder="12" style={{ width: 80 }} />
      <Input className={(state) => (state.valid === false ? "wrong" : "")} render={<textarea rows={3} />} />
      {/* @ts-expect-error the element can be another one, so it is an HTMLElement */}
      <Input ref={(input) => input?.select()} />
      {/* @ts-expect-error invalid belongs to a Field */}
      <Input invalid />
      {/* @ts-expect-error the value is text */}
      <Input onValueChange={(next: number) => next} />
    </>
  );
}

export function Fields() {
  const field = React.useRef<HTMLDivElement>(null), label = React.useRef<HTMLLabelElement>(null), description = React.useRef<HTMLParagraphElement>(null), error = React.useRef<HTMLDivElement>(null);
  const element = React.useRef<HTMLElement>(null), actions = React.useRef<BaseField.Root.Actions>(null);
  return (
    <Field ref={field} name="email" invalid dirty touched disabled validationMode="onChange" validationDebounceTime={200} validate={(value) => (value ? null : ["Enter it.", "It is short."])} actionsRef={actions} className={(state) => (state.valid ? "fine" : undefined)}>
      <FieldLabel ref={label} nativeLabel={false} render={<div />}>Email</FieldLabel>
      <FieldControl type="email" required onValueChange={(value) => value.trim()} />
      <FieldDescription ref={description} className="mine">We never share it.</FieldDescription>
      <FieldError ref={error} match="valueMissing">Enter your email.</FieldError>
      <FieldError match />
      <FieldLabel ref={element} />
      <FieldLabel ref={(label: HTMLElement | null) => label?.click()} />
      <FieldItem disabled><FieldLabel>One</FieldLabel></FieldItem>
      {/* @ts-expect-error not a field of ValidityState */}
      <FieldError match="missing" />
      {/* @ts-expect-error not one of the modes */}
      <Field validationMode="always" />
    </Field>
  );
}

/** Each props type fits its component, so an app can wrap a part. */
export const wrapped = {
  Button: (props: ButtonProps) => <Button {...props} />,
  Input: (props: InputProps) => <Input {...props} />,
  Field: (props: FieldProps) => <Field {...props} />,
  FieldLabel: (props: FieldLabelProps) => <FieldLabel {...props} />,
  FieldDescription: (props: FieldDescriptionProps) => <FieldDescription {...props} />,
  FieldError: (props: FieldErrorProps) => <FieldError {...props} />,
};
