"use client";
import { Field } from "@base-ui/react/field";
import { Input } from "../input";

export const Default = () => <Input placeholder="Search projects" aria-label="Search projects" />;

export const Filled = () => <Input defaultValue="Forest house" aria-label="Project" />;

export const Password = () => <Input type="password" defaultValue="placeholder" aria-label="Password" />;

export const Number = () => <Input type="number" defaultValue={12} aria-label="Quantity" />;

export const Date = () => <Input type="date" aria-label="Due date" />;

export const ReadOnly = () => <Input defaultValue="INV-0042" readOnly aria-label="Invoice" />;

export const Disabled = () => <Input defaultValue="Forest house" disabled aria-label="Project" />;

export const Invalid = () => (
  <Field.Root invalid>
    <Input defaultValue="deniz@" aria-label="Email" />
  </Field.Root>
);
