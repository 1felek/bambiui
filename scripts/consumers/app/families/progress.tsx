"use client";
import * as React from "react";
import { Button } from "../components/bui/button";
import { Progress, ProgressLabel, ProgressTrack, ProgressValue } from "../components/bui/progress";
import { Case, pressed, root } from "../kit";

export default function Page() {
  const [done, setDone] = React.useState<number | null>(40);
  return (
    <Case name="Own">
      <Progress ref={root} className="own" onPointerDown={pressed} value={done} max={80}><ProgressLabel>Copying</ProgressLabel><ProgressValue>{(_, value) => `${value ?? "some"} of 80`}</ProgressValue><ProgressTrack /></Progress>
      <Button onClick={() => setDone(70)}>More</Button><Button onClick={() => setDone(null)}>Unknown</Button>
    </Case>
  );
}
