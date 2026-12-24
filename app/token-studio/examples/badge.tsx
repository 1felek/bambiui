"use client";
import * as React from "react";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 } as const;

export const Default = () => <span className="bui-badge">New</span>;

export const Soft = () => <span className="bui-badge" data-variant="soft">Beta</span>;

export const Outline = () => <span className="bui-badge" data-variant="outline">Draft</span>;

export const Ghost = () => <span className="bui-badge" data-variant="ghost">Archived</span>;

export const SolidTones = () => (
  <div style={row}>
    <span className="bui-badge" data-tone="neutral">Closed</span>
    <span className="bui-badge" data-tone="secondary">Team</span>
    <span className="bui-badge" data-tone="success">Paid</span>
    <span className="bui-badge" data-tone="warning">Due soon</span>
    <span className="bui-badge" data-tone="danger">Late</span>
    <span className="bui-badge" data-tone="info">Sent</span>
  </div>
);

export const SoftTones = () => (
  <div style={row}>
    <span className="bui-badge" data-variant="soft" data-tone="neutral">Closed</span>
    <span className="bui-badge" data-variant="soft" data-tone="secondary">Team</span>
    <span className="bui-badge" data-variant="soft" data-tone="success">Paid</span>
    <span className="bui-badge" data-variant="soft" data-tone="warning">Due soon</span>
    <span className="bui-badge" data-variant="soft" data-tone="danger">Late</span>
    <span className="bui-badge" data-variant="soft" data-tone="info">Sent</span>
  </div>
);

export const OutlineTones = () => (
  <div style={row}>
    <span className="bui-badge" data-variant="outline" data-tone="success">Paid</span>
    <span className="bui-badge" data-variant="outline" data-tone="warning">Due soon</span>
    <span className="bui-badge" data-variant="outline" data-tone="danger">Late</span>
    <span className="bui-badge" data-variant="outline" data-tone="info">Sent</span>
  </div>
);

export const Sizes = () => (
  <div style={row}>
    <span className="bui-badge" data-size="small">Small</span>
    <span className="bui-badge">Default</span>
    <span className="bui-badge" data-size="large">Large</span>
  </div>
);

export const WithDot = () => (
  <span className="bui-badge" data-variant="outline" data-tone="success">
    <span className="bui-badge-dot" />Online
  </span>
);

export const WithIcon = () => (
  <span className="bui-badge" data-variant="soft" data-tone="success">
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
    Verified
  </span>
);

export const WithSpinner = () => (
  <span className="bui-badge" data-variant="soft">
    <span className="bui-spinner" data-tone="current" style={{ width: 12, height: 12 }} aria-hidden="true" />Syncing
  </span>
);

// The number alone says little, so screen readers get the whole phrase.
export const Count = () => (
  <div style={row}>
    <span className="bui-badge" data-tone="danger"><span aria-hidden="true">3</span><span className="bui-badge-hidden">3 unread messages</span></span>
    <span className="bui-badge" data-variant="soft"><span aria-hidden="true">99+</span><span className="bui-badge-hidden">More than 99 updates</span></span>
  </div>
);

export const LinkBadge = () => <a className="bui-badge" data-variant="soft" href="#release">Version 2.4</a>;

export const LongText = () => (
  <div style={{ maxWidth: 160 }}>
    <span className="bui-badge" data-variant="outline"><span className="bui-badge-text">Waiting for approval from finance</span></span>
  </div>
);

export function Removable() {
  const [tags, setTags] = React.useState(["Design", "Research", "Hiring"]);
  if (!tags.length) return <button type="button" className="bui-badge" data-variant="outline" onClick={() => setTags(["Design", "Research", "Hiring"])}>Bring back tags</button>;
  return (
    <div style={row}>
      {tags.map((tag) => (
        <span className="bui-badge" data-variant="soft" key={tag}>
          {tag}
          <button type="button" className="bui-badge-remove" aria-label={`Remove ${tag}`} onClick={() => setTags(tags.filter((name) => name !== tag))}>
            <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="m4 4 8 8m0-8-8 8" />
            </svg>
          </button>
        </span>
      ))}
    </div>
  );
}
