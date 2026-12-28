"use client";
import { Checkbox, CheckboxLabel } from "../checkbox";
import { CheckboxGroup, CheckboxGroupItem } from "../checkbox-group";

const scopes = ["read", "write", "delete"];

export function Default() {
  return (
    <CheckboxGroup defaultValue={["read"]} allValues={scopes} aria-label="Permissions">
      <CheckboxLabel>
        <Checkbox parent />
        All permissions
      </CheckboxLabel>
      {scopes.map((scope) => (
        <CheckboxGroupItem key={scope}>
          <Checkbox value={scope} />
          {scope}
        </CheckboxGroupItem>
      ))}
    </CheckboxGroup>
  );
}

export const WithoutParent = () => (
  <CheckboxGroup defaultValue={["read", "write"]} aria-label="Permissions">
    {scopes.map((scope) => (
      <CheckboxLabel key={scope}>
        <Checkbox value={scope} />
        {scope}
      </CheckboxLabel>
    ))}
  </CheckboxGroup>
);

export const Disabled = () => (
  <CheckboxGroup defaultValue={["read"]} disabled aria-label="Permissions">
    {scopes.map((scope) => (
      <CheckboxLabel key={scope}>
        <Checkbox value={scope} />
        {scope}
      </CheckboxLabel>
    ))}
  </CheckboxGroup>
);
