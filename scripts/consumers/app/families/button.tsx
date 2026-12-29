"use client";
import { Button } from "../components/bui/button";
import { Case, note, pressed, root } from "../kit";

export default function Page() {
  return (
    <>
      <Case name="Own"><Button ref={root} className="own" onPointerDown={pressed} variant="soft" onClick={() => note("own")}>Send <b>it</b></Button></Case>
      <Case name="Default"><Button type="submit" onClick={() => note("save")}>Save changes</Button></Case>
      <Case name="FocusableWhenDisabled"><Button disabled focusableWhenDisabled onClick={() => note("saving")}>Saving</Button></Case>
      <Case name="RenderedAsDiv"><Button nativeButton={false} render={<div />} onClick={() => note("div")}>Custom element</Button></Case>
      <Case name="Disabled"><Button disabled variant="soft" onClick={() => note("Disabled")}>Send <b>it</b></Button></Case>
      <Case name="ReadOnly"><Button data-readonly="" variant="soft">Send <b>it</b></Button></Case>
    </>
  );
}
