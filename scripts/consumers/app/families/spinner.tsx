"use client";
import { Button } from "../components/bui/button";
import { Spinner, SpinnerHidden, SpinnerStatus } from "../components/bui/spinner";
import { Case, pressed, root } from "../kit";

export default function Page() {
  return (
    <>
      <Case name="Own"><SpinnerStatus orientation="vertical"><Spinner ref={root} className="own" onPointerDown={pressed} size="large" />Counting<SpinnerHidden>, please wait</SpinnerHidden></SpinnerStatus></Case>
      <Case name="InButton"><Button variant="soft"><Spinner size="small" tone="current" /> Sending</Button></Case>
    </>
  );
}
