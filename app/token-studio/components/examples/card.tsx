"use client";
import { Button } from "@base-ui/react/button";
import { Field } from "@base-ui/react/field";

const photo =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 320 180' preserveAspectRatio='xMidYMid slice'%3E%3Crect width='320' height='180' fill='%23c9d7e8'/%3E%3Ccircle cx='236' cy='58' r='24' fill='%23f4e3b2'/%3E%3Cpath d='M0 180 90 70l62 74 40-44 128 80z' fill='%23455a75'/%3E%3C/svg%3E";

export const Default = () => (
  <article className="bui-card">
    <header className="bui-card-header">
      <h3 className="bui-card-title">Team plan</h3>
      <p className="bui-card-description">For up to 20 people.</p>
    </header>
    <div className="bui-card-content">Shared projects, comments and a 90-day history.</div>
    <footer className="bui-card-footer">
      <Button className="bui-button">Upgrade</Button>
      <Button className="bui-button" data-variant="ghost">Compare plans</Button>
    </footer>
  </article>
);

export const WithAction = () => (
  <article className="bui-card">
    <header className="bui-card-header">
      <h3 className="bui-card-title">Weekly report</h3>
      <p className="bui-card-description">Sent every Monday.</p>
      <Button className="bui-button bui-card-action" data-variant="outline">Edit</Button>
    </header>
    <div className="bui-card-content">Three people receive this report.</div>
  </article>
);

export const Small = () => (
  <article className="bui-card" data-size="small">
    <header className="bui-card-header">
      <h3 className="bui-card-title">Storage</h3>
      <p className="bui-card-description">12 of 50 GB used</p>
    </header>
    <div className="bui-card-content">Videos take up the most space.</div>
  </article>
);

export const Elevated = () => (
  <article className="bui-card" data-variant="elevated">
    <header className="bui-card-header">
      <h3 className="bui-card-title">Next payment</h3>
      <p className="bui-card-description">January 14</p>
    </header>
    <div className="bui-card-content">$48 for four seats.</div>
  </article>
);

export const Filled = () => (
  <article className="bui-card" data-variant="filled">
    <header className="bui-card-header">
      <h3 className="bui-card-title">Need a hand?</h3>
      <p className="bui-card-description">We reply within a day.</p>
    </header>
    <div className="bui-card-content">Write to support from any project.</div>
  </article>
);

export const Divided = () => (
  <article className="bui-card" data-divided="">
    <header className="bui-card-header">
      <h3 className="bui-card-title">Delete workspace</h3>
    </header>
    <div className="bui-card-content">Projects and files are removed for everyone.</div>
    <footer className="bui-card-footer">
      <Button className="bui-button" data-variant="outline">Delete workspace</Button>
    </footer>
  </article>
);

export const WithImage = () => (
  <article className="bui-card">
    <img className="bui-card-media" src={photo} alt="Mountains under a low sun" />
    <header className="bui-card-header">
      <h3 className="bui-card-title">Two days in the hills</h3>
      <p className="bui-card-description">Route, huts and packing list.</p>
    </header>
  </article>
);

export const Horizontal = () => (
  <article className="bui-card" data-orientation="horizontal">
    <img className="bui-card-media" src={photo} alt="" />
    <div className="bui-card-body">
      <header className="bui-card-header">
        <h3 className="bui-card-title">Ridge walk</h3>
        <p className="bui-card-description">14 km, 5 hours</p>
      </header>
      <div className="bui-card-content">Starts at the station.</div>
    </div>
  </article>
);

// The link in the title covers the card, so its name stays short and the text stays readable.
export const LinkCard = () => (
  <article className="bui-card">
    <header className="bui-card-header">
      <h3 className="bui-card-title"><a className="bui-card-link" href="#guide">Getting started</a></h3>
      <p className="bui-card-description">Set up your first project in ten minutes.</p>
    </header>
  </article>
);

export const WithForm = () => (
  <form className="bui-card" onSubmit={(event) => event.preventDefault()}>
    <header className="bui-card-header">
      <h3 className="bui-card-title">Sign in</h3>
      <p className="bui-card-description">We send a link to your email.</p>
    </header>
    <div className="bui-card-content">
      <Field.Root className="bui-field">
        <Field.Label className="bui-field-label">Email</Field.Label>
        <Field.Control className="bui-input" type="email" autoComplete="email" placeholder="deniz@example.com" />
      </Field.Root>
    </div>
    <footer className="bui-card-footer">
      <Button className="bui-button" type="submit">Send link</Button>
    </footer>
  </form>
);
