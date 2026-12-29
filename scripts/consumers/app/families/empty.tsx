"use client";
import { Button } from "../components/bui/button";
import { Empty, EmptyActions, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "../components/bui/empty";
import { Case, note, pressed, root } from "../kit";

export default function Page() {
  return (
    <>
      <Case name="Own"><Empty ref={root} className="own" onPointerDown={pressed} variant="outline"><EmptyMedia variant="icon"><span aria-hidden="true">☁</span></EmptyMedia><EmptyHeader><EmptyTitle render={<h2 />}>No files</EmptyTitle><EmptyDescription>Drop one <i>here</i>.</EmptyDescription></EmptyHeader></Empty></Case>
      <Case name="Default"><Empty size="small"><EmptyTitle>Nothing found</EmptyTitle><EmptyActions><Button onClick={() => note("own")}>Look again</Button><Button variant="ghost">Go back</Button></EmptyActions></Empty></Case>
    </>
  );
}
