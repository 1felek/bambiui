"use client";
import * as React from "react";
import { Alert, AlertAction, AlertActions, AlertClose, AlertContent, AlertDescription, AlertTitle } from "../alert";

// Part of the page from the start, so it has no role. Add role="status" or role="alert" to one that appears later.
export const Default = () => (
  <Alert>
    <AlertContent>
      <AlertTitle>Exports moved</AlertTitle>
      <AlertDescription>Find them under Files.</AlertDescription>
    </AlertContent>
  </Alert>
);

export const Info = () => (
  <Alert tone="info">
    <AlertContent>
      <AlertTitle>Maintenance on Sunday</AlertTitle>
      <AlertDescription>Uploads pause from 02:00 to 03:00.</AlertDescription>
    </AlertContent>
  </Alert>
);

export const Success = () => (
  <Alert tone="success">
    <AlertContent>
      <AlertTitle>Domain connected</AlertTitle>
      <AlertDescription>Your site is live.</AlertDescription>
    </AlertContent>
  </Alert>
);

export const Warning = () => (
  <Alert tone="warning">
    <AlertContent>
      <AlertTitle>Card expires soon</AlertTitle>
      <AlertDescription>Add a new one before January 31.</AlertDescription>
    </AlertContent>
  </Alert>
);

export const Danger = () => (
  <Alert tone="danger">
    <AlertContent>
      <AlertTitle>Payment failed</AlertTitle>
      <AlertDescription>Your bank declined the charge.</AlertDescription>
    </AlertContent>
  </Alert>
);

export const Soft = () => (
  <div style={{ display: "grid", gap: 8 }}>
    <Alert variant="soft"><AlertContent>You are viewing an old version.</AlertContent></Alert>
    <Alert variant="soft" tone="info"><AlertContent>Comments are now threaded.</AlertContent></Alert>
    <Alert variant="soft" tone="success"><AlertContent>All invoices are paid.</AlertContent></Alert>
    <Alert variant="soft" tone="warning"><AlertContent>Two seats are left.</AlertContent></Alert>
    <Alert variant="soft" tone="danger"><AlertContent>Backups are turned off.</AlertContent></Alert>
  </div>
);

export const Solid = () => (
  <div style={{ display: "grid", gap: 8 }}>
    <Alert variant="solid"><AlertContent>You are viewing an old version.</AlertContent></Alert>
    <Alert variant="solid" tone="info"><AlertContent>Comments are now threaded.</AlertContent></Alert>
    <Alert variant="solid" tone="success"><AlertContent>All invoices are paid.</AlertContent></Alert>
    <Alert variant="solid" tone="warning"><AlertContent>Two seats are left.</AlertContent></Alert>
    <Alert variant="solid" tone="danger"><AlertContent>Backups are turned off.<AlertActions><AlertAction>Turn on</AlertAction></AlertActions></AlertContent></Alert>
  </div>
);

export const TitleOnly = () => (
  <Alert>
    <AlertContent><AlertTitle>This project is read-only.</AlertTitle></AlertContent>
  </Alert>
);

export const WithActions = () => (
  <Alert tone="warning">
    <AlertContent>
      <AlertTitle>Trial ends in 3 days</AlertTitle>
      <AlertDescription>Pick a plan to keep your projects.</AlertDescription>
      <AlertActions>
        <AlertAction>Choose a plan</AlertAction>
        <AlertAction render={<a href="#plans" />}>Compare</AlertAction>
      </AlertActions>
    </AlertContent>
  </Alert>
);

export const WithList = () => (
  <Alert variant="soft" tone="danger">
    <AlertContent>
      <AlertTitle>Check these fields</AlertTitle>
      <AlertDescription render={<div />}>
        <ul>
          <li>Card number</li>
          <li>Postal code</li>
        </ul>
      </AlertDescription>
    </AlertContent>
  </Alert>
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
        <Alert variant="soft" tone="info" style={{ width: "100%" }}>
          <AlertContent>Invite links now expire after a week.</AlertContent>
          <AlertClose onClick={() => show(false)} />
        </Alert>
      )}
      <p ref={content} tabIndex={-1} style={{ margin: 0 }}>Three people have not answered yet.</p>
      {!open && <AlertAction onClick={() => show(true)}>Show again</AlertAction>}
    </div>
  );
}

// The empty live region is on the page first, so the message is announced when it appears.
export function AnnouncedError() {
  const [tries, setTries] = React.useState(0);
  return (
    <div style={{ display: "grid", gap: 8, justifyItems: "start" }}>
      <AlertAction onClick={() => setTries(tries + 1)}>Save changes</AlertAction>
      <div role="alert" style={{ width: "100%" }}>
        {tries > 0 && (
          <Alert tone="danger" key={tries}>
            <AlertContent>Could not save. Check your connection.</AlertContent>
          </Alert>
        )}
      </div>
    </div>
  );
}

export const Banner = () => (
  <Alert variant="solid" tone="info" shape="banner">
    <AlertContent>Uploads pause on Sunday at 02:00.</AlertContent>
  </Alert>
);
