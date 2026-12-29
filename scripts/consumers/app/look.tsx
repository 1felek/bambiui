"use client";
import * as button from "./components/bui/examples/button";
import * as dialog from "./components/bui/examples/dialog";
import * as input from "./components/bui/examples/input";
import * as select from "./components/bui/examples/select";
import * as tabs from "./components/bui/examples/tabs";
import { Button } from "./components/bui/button";
import { Case } from "./kit";

/** The examples that the CLI wrote, one family after another, as the studio shows them. run.mjs measures both. */
export default function Look() {
  return (
    <>
      {Object.entries({ button, input, select, dialog, tabs }).map(([id, examples]) => (
        <div key={id} data-family={id}>{Object.entries(examples).map(([name, Example]) => <Case key={name} name={name}><div><Example /></div></Case>)}</div>
      ))}
      {/* In the Tailwind projects a utility wins over the component, and the theme has the design's colors. */}
      <Case name="Utilities"><Button className="px-10">Wide</Button><p className="bg-primary text-on-primary">Themed</p></Case>
    </>
  );
}
