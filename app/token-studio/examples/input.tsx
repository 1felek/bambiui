"use client";
import { Field } from "@base-ui/react/field";
import { Input } from "@base-ui/react/input";

export const Default = () => <Input className="bui-input" placeholder="Search projects" aria-label="Search projects" />;

export const Filled = () => <Input className="bui-input" defaultValue="Forest house" aria-label="Project" />;

export const Password = () => <Input className="bui-input" type="password" defaultValue="placeholder" aria-label="Password" />;

export const Number = () => <Input className="bui-input" type="number" defaultValue={12} aria-label="Quantity" />;

export const Date = () => <Input className="bui-input" type="date" aria-label="Due date" />;

export const ReadOnly = () => <Input className="bui-input" defaultValue="INV-0042" readOnly aria-label="Invoice" />;

export const Disabled = () => <Input className="bui-input" defaultValue="Forest house" disabled aria-label="Project" />;

export const Invalid = () => (
  <Field.Root invalid>
    <Input className="bui-input" defaultValue="deniz@" aria-label="Email" />
  </Field.Root>
);
