"use client";
import * as React from "react";

const paths = {
  info: "M8 7.25v4M8 4.6v.1",
  success: "m5 8.25 2 2 4-4.5",
  warning: "M8 4.5v4M8 11.2v.1",
  danger: "m5.75 5.75 4.5 4.5m0-4.5-4.5 4.5",
};

function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <span className="bui-alert-icon">
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
        <circle cx="8" cy="8" r="6.75" />
        <path d={paths[name]} />
      </svg>
    </span>
  );
}

function Close({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="bui-alert-close" aria-label="Dismiss" onClick={onClick}>
      <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
        <path d="m4 4 8 8m0-8-8 8" />
      </svg>
    </button>
  );
}

// Part of the page from the start, so it has no role. Add role="status" or role="alert" to one that appears later.
export const Default = () => (
  <div className="bui-alert">
    <Icon name="info" />
    <div className="bui-alert-content">
      <p className="bui-alert-title">Exports moved</p>
      <p className="bui-alert-description">Find them under Files.</p>
    </div>
  </div>
);

export const Info = () => (
  <div className="bui-alert" data-tone="info">
    <Icon name="info" />
    <div className="bui-alert-content">
      <p className="bui-alert-title">Maintenance on Sunday</p>
      <p className="bui-alert-description">Uploads pause from 02:00 to 03:00.</p>
    </div>
  </div>
);

export const Success = () => (
  <div className="bui-alert" data-tone="success">
    <Icon name="success" />
    <div className="bui-alert-content">
      <p className="bui-alert-title">Domain connected</p>
      <p className="bui-alert-description">Your site is live.</p>
    </div>
  </div>
);

export const Warning = () => (
  <div className="bui-alert" data-tone="warning">
    <Icon name="warning" />
    <div className="bui-alert-content">
      <p className="bui-alert-title">Card expires soon</p>
      <p className="bui-alert-description">Add a new one before January 31.</p>
    </div>
  </div>
);

export const Danger = () => (
  <div className="bui-alert" data-tone="danger">
    <Icon name="danger" />
    <div className="bui-alert-content">
      <p className="bui-alert-title">Payment failed</p>
      <p className="bui-alert-description">Your bank declined the charge.</p>
    </div>
  </div>
);

export const Soft = () => (
  <div style={{ display: "grid", gap: 8 }}>
    <div className="bui-alert" data-variant="soft"><Icon name="info" /><div className="bui-alert-content">You are viewing an old version.</div></div>
    <div className="bui-alert" data-variant="soft" data-tone="info"><Icon name="info" /><div className="bui-alert-content">Comments are now threaded.</div></div>
    <div className="bui-alert" data-variant="soft" data-tone="success"><Icon name="success" /><div className="bui-alert-content">All invoices are paid.</div></div>
    <div className="bui-alert" data-variant="soft" data-tone="warning"><Icon name="warning" /><div className="bui-alert-content">Two seats are left.</div></div>
    <div className="bui-alert" data-variant="soft" data-tone="danger"><Icon name="danger" /><div className="bui-alert-content">Backups are turned off.</div></div>
  </div>
);

export const Solid = () => (
  <div style={{ display: "grid", gap: 8 }}>
    <div className="bui-alert" data-variant="solid"><Icon name="info" /><div className="bui-alert-content">You are viewing an old version.</div></div>
    <div className="bui-alert" data-variant="solid" data-tone="info"><Icon name="info" /><div className="bui-alert-content">Comments are now threaded.</div></div>
    <div className="bui-alert" data-variant="solid" data-tone="success"><Icon name="success" /><div className="bui-alert-content">All invoices are paid.</div></div>
    <div className="bui-alert" data-variant="solid" data-tone="warning"><Icon name="warning" /><div className="bui-alert-content">Two seats are left.</div></div>
    <div className="bui-alert" data-variant="solid" data-tone="danger"><Icon name="danger" /><div className="bui-alert-content">Backups are turned off.<div className="bui-alert-actions"><button type="button" className="bui-alert-action">Turn on</button></div></div></div>
  </div>
);

export const TitleOnly = () => (
  <div className="bui-alert">
    <Icon name="info" />
    <div className="bui-alert-content"><p className="bui-alert-title">This project is read-only.</p></div>
  </div>
);

export const WithActions = () => (
  <div className="bui-alert" data-tone="warning">
    <Icon name="warning" />
    <div className="bui-alert-content">
      <p className="bui-alert-title">Trial ends in 3 days</p>
      <p className="bui-alert-description">Pick a plan to keep your projects.</p>
      <div className="bui-alert-actions">
        <button type="button" className="bui-alert-action">Choose a plan</button>
        <a className="bui-alert-action" href="#plans">Compare</a>
      </div>
    </div>
  </div>
);

export const WithList = () => (
  <div className="bui-alert" data-variant="soft" data-tone="danger">
    <Icon name="danger" />
    <div className="bui-alert-content">
      <p className="bui-alert-title">Check these fields</p>
      <div className="bui-alert-description">
        <ul>
          <li>Card number</li>
          <li>Postal code</li>
        </ul>
      </div>
    </div>
  </div>
);

// The close button goes away with the alert, so focus moves to the content after it. Put the ref and tabIndex on yours.
export function Dismissible() {
  const [open, setOpen] = React.useState(true);
  const content = React.useRef<HTMLParagraphElement>(null);
  const show = (next: boolean) => {
    content.current?.focus();
    setOpen(next);
  };
  return (
    <div style={{ display: "grid", gap: 8, justifyItems: "start" }}>
      {open && (
        <div className="bui-alert" data-variant="soft" data-tone="info" style={{ width: "100%" }}>
          <Icon name="info" />
          <div className="bui-alert-content">Invite links now expire after a week.</div>
          <Close onClick={() => show(false)} />
        </div>
      )}
      <p ref={content} tabIndex={-1} style={{ margin: 0 }}>Three people have not answered yet.</p>
      {!open && <button type="button" className="bui-alert-action" onClick={() => show(true)}>Show again</button>}
    </div>
  );
}

// The empty live region is on the page first, so the message is announced when it appears.
export function AnnouncedError() {
  const [tries, setTries] = React.useState(0);
  return (
    <div style={{ display: "grid", gap: 8, justifyItems: "start" }}>
      <button type="button" className="bui-alert-action" onClick={() => setTries(tries + 1)}>Save changes</button>
      <div role="alert" style={{ width: "100%" }}>
        {tries > 0 && (
          <div className="bui-alert" data-tone="danger" key={tries}>
            <Icon name="danger" />
            <div className="bui-alert-content">Could not save. Check your connection.</div>
          </div>
        )}
      </div>
    </div>
  );
}

export const Banner = () => (
  <div className="bui-alert" data-variant="solid" data-tone="info" data-shape="banner">
    <Icon name="info" />
    <div className="bui-alert-content">Uploads pause on Sunday at 02:00.</div>
  </div>
);
