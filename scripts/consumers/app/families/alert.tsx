"use client";
import * as React from "react";
import { Alert, AlertAction, AlertActions, AlertClose, AlertContent, AlertDescription, AlertTitle } from "../components/bui/alert";
import { Case, note, pressed, root } from "../kit";

function Notice() {
  const [seen, setSeen] = React.useState(false);
  const after = React.useRef<HTMLParagraphElement>(null);
  return <>{!seen && <Alert><AlertContent>We moved.</AlertContent><AlertClose onClick={() => { after.current?.focus(); setSeen(true); }} /></Alert>}<p ref={after} tabIndex={-1}>The rest of the page</p></>;
}
const Trial = (props: React.ComponentProps<typeof AlertAction>) => <Alert tone="warning"><AlertActions><AlertAction {...props}>Plans</AlertAction></AlertActions></Alert>;

export default function Page() {
  return (
    <>
      <Case name="Own"><Alert ref={root} className="own" onPointerDown={pressed} variant="solid" tone="danger" icon={<b>!</b>}><AlertContent><AlertTitle render={<h2 />}>No connection</AlertTitle><AlertDescription>We try <i>again</i>.</AlertDescription></AlertContent></Alert></Case>
      <Case name="Dismissible"><Notice /></Case>
      <Case name="Plain"><Trial onClick={() => note("own")} /></Case>
      <Case name="Disabled"><Trial disabled onClick={() => note("Disabled")} /></Case>
      <Case name="ReadOnly"><Trial data-readonly="" /></Case>
    </>
  );
}
