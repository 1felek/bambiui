"use client";
import { Field } from "@base-ui/react/field";
import { Select, SelectGroup, SelectGroupLabel, SelectItem, SelectPopup, SelectSeparator, SelectTrigger, SelectValue, type SelectPopupProps } from "../select";

const istanbul = { value: "ist", label: "Istanbul" };
const ankara = { value: "ank", label: "Ankara" };
const izmir = { value: "izm", label: "Izmir" };
const cities = [istanbul, ankara, izmir];

const City = ({ placeholder }: { placeholder?: string }) => (
  <SelectTrigger aria-label="City">
    <SelectValue placeholder={placeholder} />
  </SelectTrigger>
);

const Option = ({ city, disabled }: { city: (typeof cities)[number]; disabled?: boolean }) => <SelectItem value={city.value} disabled={disabled}>{city.label}</SelectItem>;

const Cities = ({ children, ...props }: SelectPopupProps) => (
  <SelectPopup aria-label="Cities" {...props}>{children ?? cities.map((city) => <Option key={city.value} city={city} />)}</SelectPopup>
);

export const Default = () => (
  <Select items={cities} defaultValue="ist">
    <City />
    <Cities />
  </Select>
);

export const Placeholder = () => (
  <Select items={cities}>
    <City placeholder="Pick a city" />
    <Cities />
  </Select>
);

export const Multiple = () => (
  <Select items={cities} multiple defaultValue={["ist", "izm"]}>
    <City />
    <Cities />
  </Select>
);

export const Grouped = () => (
  <Select items={cities} defaultValue="ank">
    <City />
    <Cities>
      <SelectGroup>
        <SelectGroupLabel>Coast</SelectGroupLabel>
        <Option city={istanbul} />
        <Option city={izmir} />
      </SelectGroup>
      <SelectSeparator />
      <SelectGroup>
        <SelectGroupLabel>Inland</SelectGroupLabel>
        <Option city={ankara} />
      </SelectGroup>
    </Cities>
  </Select>
);

export const DisabledItem = () => (
  <Select items={cities} defaultValue="ist">
    <City />
    <Cities>
      {cities.map((city) => <Option key={city.value} city={city} disabled={city.value === "ank"} />)}
    </Cities>
  </Select>
);

// The selected item opens on top of the trigger, like a native select on macOS.
export const AlignedToSelectedItem = () => (
  <Select items={cities} defaultValue="ank">
    <City />
    <Cities alignItemWithTrigger />
  </Select>
);

export const ReadOnly = () => (
  <Select items={cities} defaultValue="ist" readOnly>
    <City />
    <Cities />
  </Select>
);

export const Disabled = () => (
  <Select items={cities} defaultValue="ist" disabled>
    <City />
    <Cities />
  </Select>
);

export const Invalid = () => (
  <Field.Root invalid>
    <Select items={cities}>
      <City placeholder="Pick a city" />
      <Cities />
    </Select>
  </Field.Root>
);
