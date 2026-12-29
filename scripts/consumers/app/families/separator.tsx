"use client";
import { Separator } from "../components/bui/separator";
import { Case, pressed, root } from "../kit";

export default function Page() {
  return (
    <Case name="Own">
      <p>Above</p>
      <Separator ref={root} className="own" onPointerDown={pressed} />
      <div style={{ display: "flex", gap: 8, height: 24 }}>Left <Separator orientation="vertical" aria-hidden /> Right</div>
    </Case>
  );
}
