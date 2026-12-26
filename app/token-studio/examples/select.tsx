"use client";
import { Field } from "@base-ui/react/field";
import { Select } from "@base-ui/react/select";

const istanbul = { value: "ist", label: "Istanbul" };
const ankara = { value: "ank", label: "Ankara" };
const izmir = { value: "izm", label: "Izmir" };
const cities = [istanbul, ankara, izmir];

function Trigger({ placeholder }: { placeholder?: string }) {
  return (
    <Select.Trigger className="bui-select-trigger" aria-label="City">
      <Select.Value placeholder={placeholder} />
      <Select.Icon className="bui-select-icon">
        <Chevron />
      </Select.Icon>
    </Select.Trigger>
  );
}

function Option({ city, disabled }: { city: (typeof cities)[number]; disabled?: boolean }) {
  return (
    <Select.Item value={city.value} disabled={disabled} className="bui-select-item">
      <Select.ItemText>{city.label}</Select.ItemText>
      <Select.ItemIndicator className="bui-select-item-indicator">
        <Check />
      </Select.ItemIndicator>
    </Select.Item>
  );
}

function Popup({ children, ...props }: Select.Positioner.Props) {
  return (
    <Select.Portal>
      <Select.Positioner className="bui-positioner" sideOffset={6} alignItemWithTrigger={false} {...props}>
        <Select.Popup className="bui-select-popup">
          <Select.List aria-label="Cities">{children ?? cities.map((city) => <Option key={city.value} city={city} />)}</Select.List>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  );
}

export const Default = () => (
  <Select.Root items={cities} defaultValue="ist">
    <Trigger />
    <Popup />
  </Select.Root>
);

export const Placeholder = () => (
  <Select.Root items={cities}>
    <Trigger placeholder="Pick a city" />
    <Popup />
  </Select.Root>
);

export const Multiple = () => (
  <Select.Root items={cities} multiple defaultValue={["ist", "izm"]}>
    <Trigger />
    <Popup />
  </Select.Root>
);

export const Grouped = () => (
  <Select.Root items={cities} defaultValue="ank">
    <Trigger />
    <Popup>
      <Select.Group>
        <Select.GroupLabel className="bui-select-group-label">Coast</Select.GroupLabel>
        <Option city={istanbul} />
        <Option city={izmir} />
      </Select.Group>
      <Select.Separator className="bui-select-separator" />
      <Select.Group>
        <Select.GroupLabel className="bui-select-group-label">Inland</Select.GroupLabel>
        <Option city={ankara} />
      </Select.Group>
    </Popup>
  </Select.Root>
);

export const DisabledItem = () => (
  <Select.Root items={cities} defaultValue="ist">
    <Trigger />
    <Popup>
      {cities.map((city) => <Option key={city.value} city={city} disabled={city.value === "ank"} />)}
    </Popup>
  </Select.Root>
);

// The selected item opens on top of the trigger, like a native select on macOS.
export const AlignedToSelectedItem = () => (
  <Select.Root items={cities} defaultValue="ank">
    <Trigger />
    <Popup alignItemWithTrigger />
  </Select.Root>
);

export const ReadOnly = () => (
  <Select.Root items={cities} defaultValue="ist" readOnly>
    <Trigger />
    <Popup />
  </Select.Root>
);

export const Disabled = () => (
  <Select.Root items={cities} defaultValue="ist" disabled>
    <Trigger />
    <Popup />
  </Select.Root>
);

export const Invalid = () => (
  <Field.Root invalid>
    <Select.Root items={cities}>
      <Trigger placeholder="Pick a city" />
      <Popup />
    </Select.Root>
  </Field.Root>
);

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.25" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  );
}
