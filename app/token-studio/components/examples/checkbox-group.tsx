"use client";
import { Checkbox } from "@base-ui/react/checkbox";
import { CheckboxGroup } from "@base-ui/react/checkbox-group";

const scopes = ["read", "write", "delete"];

export function Default() {
  return (
    <CheckboxGroup className="bui-checkbox-group" defaultValue={["read"]} allValues={scopes} aria-label="Permissions">
      <label className="bui-checkbox-label">
        <Checkbox.Root className="bui-checkbox" parent>
          <Checkbox.Indicator
            className="bui-checkbox-indicator"
            render={(props, state) => <span {...props}>{state.indeterminate ? <Dash /> : <Check />}</span>}
          />
        </Checkbox.Root>
        All permissions
      </label>
      {scopes.map((scope) => (
        <label key={scope} className="bui-checkbox-label bui-checkbox-group-item">
          <Checkbox.Root className="bui-checkbox" value={scope}>
            <Checkbox.Indicator className="bui-checkbox-indicator">
              <Check />
            </Checkbox.Indicator>
          </Checkbox.Root>
          {scope}
        </label>
      ))}
    </CheckboxGroup>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.25" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  );
}

function Dash() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.25" aria-hidden="true">
      <path d="M4 8h8" />
    </svg>
  );
}

export const WithoutParent = () => (
  <CheckboxGroup className="bui-checkbox-group" defaultValue={["read", "write"]} aria-label="Permissions">
    {scopes.map((scope) => (
      <label key={scope} className="bui-checkbox-label">
        <Checkbox.Root className="bui-checkbox" value={scope}>
          <Checkbox.Indicator className="bui-checkbox-indicator">
            <Check />
          </Checkbox.Indicator>
        </Checkbox.Root>
        {scope}
      </label>
    ))}
  </CheckboxGroup>
);

export const Disabled = () => (
  <CheckboxGroup className="bui-checkbox-group" defaultValue={["read"]} disabled aria-label="Permissions">
    {scopes.map((scope) => (
      <label key={scope} className="bui-checkbox-label">
        <Checkbox.Root className="bui-checkbox" value={scope}>
          <Checkbox.Indicator className="bui-checkbox-indicator">
            <Check />
          </Checkbox.Indicator>
        </Checkbox.Root>
        {scope}
      </label>
    ))}
  </CheckboxGroup>
);
