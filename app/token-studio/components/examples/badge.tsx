"use client";
import * as React from "react";
import { Badge, BadgeDot, BadgeHidden, BadgeRemove, BadgeText } from "../badge";
import { Spinner } from "../spinner";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 } as const;

export const Default = () => <Badge>New</Badge>;

export const Soft = () => <Badge variant="soft">Beta</Badge>;

export const Outline = () => <Badge variant="outline">Draft</Badge>;

export const Ghost = () => <Badge variant="ghost">Archived</Badge>;

export const SolidTones = () => (
  <div style={row}>
    <Badge tone="neutral">Closed</Badge>
    <Badge tone="secondary">Team</Badge>
    <Badge tone="success">Paid</Badge>
    <Badge tone="warning">Due soon</Badge>
    <Badge tone="danger">Late</Badge>
    <Badge tone="info">Sent</Badge>
  </div>
);

export const SoftTones = () => (
  <div style={row}>
    <Badge variant="soft" tone="neutral">Closed</Badge>
    <Badge variant="soft" tone="secondary">Team</Badge>
    <Badge variant="soft" tone="success">Paid</Badge>
    <Badge variant="soft" tone="warning">Due soon</Badge>
    <Badge variant="soft" tone="danger">Late</Badge>
    <Badge variant="soft" tone="info">Sent</Badge>
  </div>
);

export const OutlineTones = () => (
  <div style={row}>
    <Badge variant="outline" tone="success">Paid</Badge>
    <Badge variant="outline" tone="warning">Due soon</Badge>
    <Badge variant="outline" tone="danger">Late</Badge>
    <Badge variant="outline" tone="info">Sent</Badge>
  </div>
);

export const Sizes = () => (
  <div style={row}>
    <Badge size="small">Small</Badge>
    <Badge>Default</Badge>
    <Badge size="large">Large</Badge>
  </div>
);

export const WithDot = () => (
  <Badge variant="outline" tone="success">
    <BadgeDot />Online
  </Badge>
);

export const WithIcon = () => (
  <Badge variant="soft" tone="success">
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
    Verified
  </Badge>
);

export const WithSpinner = () => (
  <Badge variant="soft">
    <Spinner tone="current" style={{ width: 12, height: 12 }} />Syncing
  </Badge>
);

// The number alone says little, so screen readers get the whole phrase.
export const Count = () => (
  <div style={row}>
    <Badge tone="danger"><span aria-hidden="true">3</span><BadgeHidden>3 unread messages</BadgeHidden></Badge>
    <Badge variant="soft"><span aria-hidden="true">99+</span><BadgeHidden>More than 99 updates</BadgeHidden></Badge>
  </div>
);

export const LinkBadge = () => <Badge variant="soft" render={<a href="#release" />}>Version 2.4</Badge>;

export const LongText = () => (
  <div style={{ maxWidth: 160 }}>
    <Badge variant="outline"><BadgeText>Waiting for approval from finance</BadgeText></Badge>
  </div>
);

// A removed badge takes its button with it. Focus moves to the next badge, from the last one to the one before it,
// and to what replaces the badges when none is left.
export function Removable() {
  const [tags, setTags] = React.useState(["Design", "Research", "Hiring"]);
  const list = React.useRef<HTMLDivElement>(null);
  const next = React.useRef<number | undefined>(undefined);
  const change = (left: string[], focus: number) => {
    next.current = focus;
    setTags(left);
  };
  React.useEffect(() => {
    if (next.current === undefined) return;
    const buttons: ArrayLike<HTMLButtonElement> = list.current?.querySelectorAll("button") ?? [];
    buttons[Math.min(next.current, buttons.length - 1)]?.focus();
    next.current = undefined;
  }, [tags]);
  return (
    <div style={row} ref={list}>
      {tags.map((tag, index) => (
        <Badge variant="soft" key={tag}>
          {tag}
          <BadgeRemove aria-label={`Remove ${tag}`} onClick={() => change(tags.filter((name) => name !== tag), index)} />
        </Badge>
      ))}
      {tags.length === 0 && (
        <Badge variant="outline" render={<button type="button" />} onClick={() => change(["Design", "Research", "Hiring"], 0)}>Bring back tags</Badge>
      )}
    </div>
  );
}
