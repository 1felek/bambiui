# bambiui

Adds a design made in the bambiui studio to a React project that uses Base UI. It writes plain CSS and, if you want them, React components you own. There is no runtime package.

```sh
npx bambiui init bui1_…      # the code from "Copy design code" in the studio
npx bambiui add button dialog
npx bambiui update bui1_…    # after changing the design
```

- `init` writes `bambiui.json` and `bambiui.css`, plus a Tailwind v4 theme when the project uses Tailwind 4. It then prints the import and install steps, for the package manager of the project or its workspace; it does not edit your layout or install packages.
- `add` writes components to `components/bui/`, with the files they import. They are yours to edit. `--examples` adds examples of how to use them. See [components](#components).
- `update` writes the CSS again from a new design, or from your edits to `bambiui.json`. It never touches a component.
- `init`, `add` and `update` name the packages that are missing, older than tested, of another major version or of an unknown one, and go on.
- `list` shows every component. `--dry-run` shows what would change. `--help` lists the path options, which are kept in `bambiui.json` under `output`.

Generated CSS is replaced on every run, so change the design rather than that file. A file that differs only in Windows line endings or a byte order mark counts as unchanged and is left alone. A file bambiui did not write is never replaced without `--overwrite`, and if one file is refused, none are written.

Everything stays inside the project folder. An output that a symlink or Windows junction leads out of it is refused, also with `--overwrite`; links that stay inside work. In a monorepo, run the CLI in the package that owns the files, or name that package:

```sh
npx bambiui init --cwd packages/ui
```

Two outputs cannot be the same file, and none can be `bambiui.json` or `package.json`. Names that differ only in upper and lower case count as the same on every system. `add` looks for such a name beside each component that is there already, so it stops, and writes nothing, when that folder cannot be listed.

Each file is replaced whole, so a run that fails leaves it old or new, never cut. If a run stops part way, the message says how to finish it. One run at a time writes to a project: others wait a few seconds for `bambiui.json.lock`. If a killed run left that file behind, the next one says so; delete it when no bambiui is running. Fields you add to `bambiui.json` yourself are kept.

## Components

This is about 0.6.0 and later. Up to 0.5.1, `add` copies examples with sample text instead, and has no `--examples` and no `add cx`: see [from 0.3, 0.4 or 0.5](#from-03-04-or-05). While `npx bambiui@latest --version` says 0.5.1, that is what you get.

`npx bambiui add field` writes `field.tsx` and what it imports: `input.tsx` and the small helper `cx.ts`. Import them and give them your own content:

```tsx
import { Button } from "@/components/bui/button";

<Button variant="soft" onClick={save}>Save</Button>
```

- They are thin: Base UI's own parts and props with the design's classes. There is no bambiui package to import from.
- `--examples` also writes `examples/<component>.tsx`, which shows the variants with sample text, and the components that example uses. The Table example needs `@tanstack/react-table`; the Table component does not.
- "Goes well with" names other components that are often used with it. They are not installed until you ask.
- Forms have two open limits, a reset and `<NativeSelect multiple>`: see [what your app does](#forms-reset-and-multiple-native-selects).
- A component this version does not have yet is refused by name, and nothing is written.

What happens to a file that is there already:

| Your file | You named it in the command | Another component only needs it |
| --- | --- | --- |
| Same text | Left alone | Left alone |
| Different, and it exports all that is needed | Refused; `--overwrite` replaces it | Kept, also with `--overwrite` |
| Different, and an export is missing | Refused; `--overwrite` replaces it | Refused, with the missing names. Name it too, with `--overwrite`, to replace it |

Only the exports of a kept file are compared, by name, so test your app after you add to it. If they cannot be told from its text, as with `export *`, the file is kept and the message says that nothing was checked. `--overwrite` prints the exports a file loses. Look first with `--dry-run`.

The components share `cx.ts`. `npx bambiui add cx --overwrite` updates that one file and nothing else, and it can affect every component that imports it. With `add cx` alone, `--components` holds for that run only and is not saved, and options for other files are refused.

### Examples

Each is a file of its own in your app. `@/` is the alias of your `src` folder; a relative path works as well. In Next.js, a file with state or handlers starts with `"use client"`.

**Set up**, then add what you need. `init` prints the install and import steps for your project:

```sh
npx bambiui init bui1_…
npm install @base-ui/react
npx bambiui add button field dialog select form table
```

```tsx
import "./bambiui.css"; // once, in your root layout or entry file
```

**Button and Input.** They take every prop, event and `ref` of Base UI's own:

```tsx
import { useState } from "react";
import { Button } from "@/components/bui/button";
import { Input } from "@/components/bui/input";

export function Rename({ save }: { save: (name: string) => void }) {
  const [name, setName] = useState("Forest house");
  return (
    <>
      <Input aria-label="Project name" value={name} onValueChange={setName} />
      <Button disabled={!name} onClick={() => save(name)}>Save</Button>
      <Button variant="ghost" onClick={() => setName("")}>Clear</Button>
    </>
  );
}
```

A link is not a `Button`: write `<a className="bui-button" data-variant="soft" href="/plans">`.

**Dialog and Select.** You write the parts and their content; `DialogPopup` and `SelectPopup` bring the portal, backdrop and position with them. `render` makes a `Button` the trigger:

```tsx
import { useState } from "react";
import { Button } from "@/components/bui/button";
import { Dialog, DialogActions, DialogClose, DialogDescription, DialogPopup, DialogTitle, DialogTrigger } from "@/components/bui/dialog";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "@/components/bui/select";

const roles = { viewer: "Can view", editor: "Can edit" };

export function Invite({ save }: { save: (role: string | null) => void }) {
  const [role, setRole] = useState<string | null>("viewer");
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="soft" />}>Invite</DialogTrigger>
      <DialogPopup>
        <DialogTitle>Invite Deniz</DialogTitle>
        <DialogDescription>You can change the role later.</DialogDescription>
        <Select items={roles} value={role} onValueChange={setRole}>
          <SelectTrigger aria-label="Role"><SelectValue /></SelectTrigger>
          <SelectPopup>
            {Object.entries(roles).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
          </SelectPopup>
        </Select>
        <DialogActions>
          <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
          <DialogClose render={<Button />} onClick={() => save(role)}>Send</DialogClose>
        </DialogActions>
      </DialogPopup>
    </Dialog>
  );
}
```

Popups go to the end of `<body>`. For one that belongs in another place, such as a part of the page with its own `data-bui-mode`, write `<DialogPopup portal={{ container }}>`.

**A form.** Each `Field` has a `name`, and links its label, description and error to the control in it. `errors` shows what your server answers, by the same names:

```tsx
import { useState } from "react";
import { Button } from "@/components/bui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/bui/field";
import { Form } from "@/components/bui/form";
import { Input } from "@/components/bui/input";

export function SignUp({ save }: { save: (values: { email: string }) => Promise<string | undefined> }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <Form<{ email: string }>
      errors={errors}
      onFormSubmit={async (values) => {
        const problem = await save(values);
        setErrors(problem ? { email: problem } : {});
      }}
    >
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input type="email" required />
        <FieldDescription>For your receipts only.</FieldDescription>
        <FieldError />
      </Field>
      <Button type="submit">Sign up</Button>
    </Form>
  );
}
```

To refuse a change, call `cancel()` on the second argument of its handler: `onCheckedChange={(checked, details) => { if (busy) details.cancel(); }}`. Autocomplete is an exception, since Base UI 1.8.0 takes the new text before it asks: hold its `value` in your app and do not set it.

**Table.** The component is native markup with your rows, and `add table` needs no other package:

```tsx
import { Table } from "@/components/bui/table";

export function Invoices({ rows }: { rows: { id: string; client: string; amount: number }[] }) {
  return (
    <Table caption="Latest invoices" striped>
      <thead>
        <tr><th scope="col">Invoice</th><th scope="col">Client</th><th scope="col" data-align="end">Amount</th></tr>
      </thead>
      <tbody>
        {rows.map(({ id, client, amount }) => (
          <tr key={id}><th scope="row">{id}</th><td>{client}</td><td data-align="end">{amount}</td></tr>
        ))}
      </tbody>
    </Table>
  );
}
```

For sorting, filters, pages and selection, `npx bambiui add table --examples` also writes `examples/table.tsx`, with the Button, Checkbox, Input and Menu it uses. That file needs `@tanstack/react-table`, and `add` prints the command that installs it.

**Your own look.** Your `className` comes after ours, and may be a function of the part's state. `variant` takes the values the design has:

```tsx
import { Button, type ButtonProps } from "@/components/bui/button";

export const Look = () => (
  <>
    <Button variant="outline" className="wide">Export</Button>
    <Button className={({ disabled }) => (disabled ? "waiting" : "wide")}>Import</Button>
  </>
);

/** A variant of your own, for the whole app. */
export const DangerButton = (props: Omit<ButtonProps, "className" | "variant">) => <Button className="danger" {...props} />;
```

```css
/* Without Tailwind, load this after bambiui.css. */
.bui-button.danger, .bui-button.danger:hover { background: var(--bui-color-danger); color: var(--bui-color-on-danger); }
```

Or edit `button.tsx`: it is your file. `update` never touches it, and `add button` refuses to replace it without `--overwrite`.

**Getting a newer version of a file.** Look first, then replace what you name:

```sh
npx bambiui add button --overwrite --dry-run   # what would change, and which exports go away
npx bambiui add button --overwrite             # that component; your edits to it are lost
npx bambiui add cx --overwrite                 # the shared helper alone
```

**With your agent,** in the project: `get_component` with `target: "project"`, `ids: ["dialog"]` and `source: true` or `example: true` returns the file or its example, without writing. `add_components` with `ids: ["dialog"]`, and `examples: true` if you want them, writes the same files as `add`.

### Forms: reset and multiple native selects

Two limits of forms with Base UI 1.8.0 are open. The components of bambiui do not fix them, so handle them in your app. This is about the components that `add` writes now; 0.5.1 and earlier [copied examples](#from-03-04-or-05).

**A reset does not bring every control back.** ([#126](https://github.com/1felek/bambiui/issues/126)) It is the same for `<button type="reset">`, `form.reset()` and React 19's `<form action>`:

| Control | After a reset |
| --- | --- |
| Input, Textarea, Native select, when your app does not hold the value | Back at the first value |
| Checkbox, Switch, Radio group, Checkbox group | Shows the last choice, but the form sends the first value. After the next render it sends the last choice again |
| Number field, OTP field, Slider, Select, Combobox, Autocomplete | Keeps the last value, shown and sent |
| Any control whose value your app holds | As above, but Input and Textarea keep your value, and a Native select can show another option until the next render. Your value changes only when you set it |

To start a form again, set back the values you hold and give a new `key` to a `Fragment` around the fields. Do it in `onReset`, and after a save that worked:

```tsx
import { Fragment, useState, type FormEvent } from "react";
import { Button } from "@/components/bui/button";
import { Checkbox, CheckboxLabel } from "@/components/bui/checkbox";
import { Field } from "@/components/bui/field";
import { Form } from "@/components/bui/form";
import { Switch, SwitchLabel } from "@/components/bui/switch";

export function Settings({ save }: { save: (data: FormData) => Promise<void> }) {
  const [round, setRound] = useState(0);
  const [status, setStatus] = useState<"saving" | "failed" | null>(null);
  const [mail, setMail] = useState(true); // a value your app holds

  function startAgain() {
    setMail(true); // set back every value you hold
    setRound((n) => n + 1); // the other controls start again
    setStatus(null);
  }
  function reset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); // the browser's own reset changes only some controls
    if (status !== "saving") startAgain();
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "saving") return;
    setStatus("saving"); // blocks the fields: a change made now would be lost
    try {
      await save(new FormData(event.currentTarget));
      startAgain();
    } catch {
      setStatus("failed"); // every entry stays
    }
  }

  return (
    <Form onSubmit={submit} onReset={reset}>
      <Fragment key={round}>
        <Field name="terms" disabled={status === "saving"}>
          <CheckboxLabel><Checkbox /> I agree</CheckboxLabel>
        </Field>
        <Field name="mail" disabled={status === "saving"}>
          <SwitchLabel><Switch checked={mail} onCheckedChange={setMail} /> News by mail</SwitchLabel>
        </Field>
      </Fragment>
      {status === "failed" && <p role="alert">Not saved. Try again.</p>}
      <Button type="submit">Save</Button>
      <Button type="reset">Reset</Button>
    </Form>
  );
}
```

Put every field inside the `Fragment` and the buttons outside, so that they keep the focus. A text field that sent the form with Enter loses the focus while it is disabled: after a save that failed, your app puts it back, in an effect that runs when the field is enabled again. Keep `preventDefault()` in `reset`: without it, a Native select whose value you hold can show the wrong option.

**With `<form action>`, React resets the form after every action, also when saving failed.** Then the entries are in the state of the table above. An action that throws without a `catch` loses all of them: the nearest error page replaces the form. If saving can fail, save in `onSubmit` as above. If not, start again inside the action; after an `await`, do it in `startTransition`.

**`<NativeSelect multiple>` in a `Field` loses choices.** ([#132](https://github.com/1felek/bambiui/issues/132)) `onFormSubmit` gets only the first one, and `validate` gets no list. Use `<Select multiple>`, or read the form and the element yourself. `getAll` gives every choice; `Object.fromEntries(new FormData(form))` keeps only the last:

```tsx
import { useRef } from "react";
import { Button } from "@/components/bui/button";
import { Field, FieldError, FieldLabel } from "@/components/bui/field";
import { Form } from "@/components/bui/form";
import { NativeSelect } from "@/components/bui/native-select";

export function Kinds({ save }: { save: (kinds: FormDataEntryValue[]) => void }) {
  const select = useRef<HTMLSelectElement>(null);
  return (
    <Form onSubmit={(event) => {
      event.preventDefault();
      save(new FormData(event.currentTarget).getAll("kinds")); // in place of onFormSubmit
    }}>
      <Field name="kinds" validate={() => (select.current!.selectedOptions.length < 2 ? "Choose at least two." : null)}>
        <FieldLabel>Kinds</FieldLabel>
        <NativeSelect multiple ref={select}>
          <option value="a">A</option>
          <option value="b">B</option>
          <option value="c">C</option>
        </NativeSelect>
        <FieldError />
      </Field>
      <Button type="submit">Save</Button>
    </Form>
  );
}
```

### From 0.3, 0.4 or 0.5

There, `add` copied examples, to the same file names. They keep working, and this version does not replace one unless you name it with `--overwrite`. It tells you when a file is such an example and whether you edited it.

- To keep the old files, install beside them: `npx bambiui add button --components src/components/bambi`. Later runs use that folder too.
- To replace one, first look at what your app imports from it, with `npx bambiui add button --overwrite --dry-run`. The names it lists, such as `Soft`, are in the new example: add `--examples` and import them from there.
- Do not run 0.5 on the project again: it writes examples. `npx bambiui@latest` avoids that.

## What it works with

- All 37 families of Base UI 1.8, with Base UI 1.8.0 or a later 1.x, and 15 basics Base UI does not have. Families added after 1.8 are not covered. The Table example also needs `@tanstack/react-table`.
- Tested with Base UI 1.8.0 and TanStack Table 9.3.7, so use these or a later 1.x and 9.x. Older 1.x and 9.x versions are not tested; Base UI before 1.6 lacks parts that are used, such as the OTP field's. TanStack Table 8 has another API and does not work. A later major version is not tested.
- React 18 or 19, and Node.js 20 or later for the CLI.
- Tailwind is optional. With version 4, put these lines in your main CSS file, after `@import "tailwindcss"`; `init` prints them with the paths of your project:

  ```css
  @import "./bambiui.tailwind.css";
  @import "./bambiui.css" layer(components);
  ```

  The layer lets utilities change a component, as in `className="bui-button px-10"`. CSS of your own outside a layer, such as an `h2 { … }` rule of a project template, wins over the components as well, so put it in `@layer base`. Remove any other import of `bambiui.css`: without the layer it wins over every utility. Projects set up with 0.5 or earlier have that import. Without Tailwind, import the file plainly.
- Components are light until `data-bui-mode="dark"` is set on `<html>`, also where the rest of the page turns dark with the system.

The CLI reads the installed version of a package, else the range in `package.json`, or in a catalog of pnpm, Yarn or Bun. It looks in the project and in the folders above it, up to the root of the workspace or Git repository.

## Your AI agent

`npx bambiui mcp` is a [Model Context Protocol](https://modelcontextprotocol.io) server, so your own agent can create design systems and change any token of any component. In Claude Code:

```sh
claude mcp add bambiui -- npx -y bambiui@latest mcp
```

Other agents take the same command in their MCP settings: `npx` with the arguments `-y`, `bambiui@latest`, `mcp`.

- In the studio: the agent opens [the studio](https://bambiui.com/studio) in your browser and you press Connect. It then works on the design system you have open, and you see and can undo each change. A system it creates stays until you delete it in the studio. If you open another system, the agent has to read that one before it can change it or copy it to the project. The connection is a server on `127.0.0.1` with a key that changes on every start; it answers only the studio.
- In the project: the agent changes `bambiui.json` and writes the CSS again. It can also copy a design from the studio to the project, or back, read the source and the example of a component, each with the names of the files and packages it imports, and add components with their examples. It never replaces a file that is different; only you can, with the CLI.
- `--cwd <path>` sets the project folder, `--no-open` prints the link instead of opening a browser, and `--studio <url>` connects to another copy of the studio.

Version 0.5.1 changes a design in the studio only when it is the one the agent read. Agents that still run 0.5.0 change whichever is open, so start a new session after updating. If the agent asks you to reload the studio, that tab is from before 0.5.1.

Version 0.5 adds the MCP server. Version 0.4 adds 14 components Base UI does not have, such as card, badge, alert and pagination. It reads projects set up with 0.3; run `npx bambiui@latest add card` to use one there. If 0.3 says "unknown component" about a design from the studio, use `npx bambiui@latest`.

Version 0.3 was a new program. Projects set up with bambiui 0.2 or earlier are not read.

## License

MIT, for the CLI, the CSS it generates and the components and examples it copies. Your designs are yours.
