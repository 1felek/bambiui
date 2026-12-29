"use client";
import * as React from "react";
import { Button } from "../components/bui/button";
import { Meter, MeterLabel, MeterTrack, MeterValue } from "../components/bui/meter";
import { Case, pressed, root } from "../kit";

export default function Page() {
  const [used, setUsed] = React.useState(6);
  return (
    <Case name="Own">
      <Meter ref={root} className="own" onPointerDown={pressed} value={used} max={8}><MeterLabel>Seats</MeterLabel><MeterValue>{(_, value) => `${value} taken`}</MeterValue><MeterTrack /></Meter>
      <Button onClick={() => setUsed(7)}>One more</Button>
    </Case>
  );
}
