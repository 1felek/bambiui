"use client";
import * as React from "react";
import { Badge, BadgeDot, BadgeHidden, BadgeRemove, BadgeText } from "../components/bui/badge";
import { Case, note, pressed, root } from "../kit";

function Topics() {
  const [topics, setTopics] = React.useState(["Art", "Music", "Film"]);
  const box = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { if (topics.length < 3) box.current?.querySelector("button")?.focus(); }, [topics]);
  return <div ref={box}>{topics.map((topic) => <Badge key={topic} tone="info">{topic}<BadgeRemove aria-label={`Drop ${topic}`} onClick={() => setTopics(topics.filter((other) => other !== topic))} /></Badge>)}</div>;
}
const Tag = (props: Omit<React.ComponentProps<typeof BadgeRemove>, "aria-label">) => <Badge>Art<BadgeRemove aria-label="Drop Art" {...props} /></Badge>;

export default function Page() {
  return (
    <>
      <Case name="Own"><Badge ref={root} className="own" onPointerDown={pressed} variant="soft" tone="success"><BadgeDot /><BadgeText>Paid</BadgeText><BadgeHidden>today</BadgeHidden></Badge></Case>
      <Case name="Removable"><Topics /></Case>
      <Case name="Plain"><Tag onClick={() => note("own")} /></Case>
      <Case name="Disabled"><Tag disabled onClick={() => note("Disabled")} /></Case>
      <Case name="ReadOnly"><Tag data-readonly="" /></Case>
    </>
  );
}
