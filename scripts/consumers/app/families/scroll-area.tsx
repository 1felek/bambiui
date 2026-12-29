"use client";
import { ScrollArea } from "../components/bui/scroll-area";
import { Case, pressed, root } from "../kit";

const lines = Array.from({ length: 30 }, (_, i) => `Log line ${i + 1}`);

export default function Page() {
  return (
    <>
      <Case name="Own"><ScrollArea ref={root} className="own" onPointerDown={pressed} fade style={{ height: 90, width: 200 }}>{lines.map((line) => <div key={line}>{line}</div>)}</ScrollArea></Case>
      <Case name="Default">
        <ScrollArea scrollbars="vertical" style={{ height: 90 }} viewport={{ role: "region", "aria-label": "Log" }}><ol>{lines.map((line) => <li key={line}>{line}</li>)}</ol></ScrollArea>
      </Case>
    </>
  );
}
