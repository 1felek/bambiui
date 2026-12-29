"use client";
import * as React from "react";

/* What the pages of the test share. They stand in for an app: each uses the installed components with content, handlers and a class of its own. */
declare global {
  interface Window {
    /** What the handlers were given, by name. */
    noted?: Record<string, unknown[]>;
    /** The element that the page's ref was given. */
    given?: Element;
    /** React has taken over the page. */
    ready?: boolean;
  }
}

export function note(name: string, value: unknown = true) {
  ((window.noted ??= {})[name] ??= []).push(value);
}
/** The ref, and the handler, that each page gives to the root of its family, or to the popup of one without a root. */
export const root = (element: Element | null) => { if (element) window.given = element; };
export const pressed = () => note("root");

/** A value that the app holds. It refuses the first change and takes the ones after it. */
export function useHeld<T>(first: T, name = "held") {
  const [value, set] = React.useState(first);
  const asked = React.useRef(false);
  const change = (next: T) => {
    note(name, next);
    if (asked.current) set(next);
    asked.current = true;
  };
  return [value, change] as const;
}

export function Case({ name, children }: { name: string; children: React.ReactNode }) {
  React.useEffect(() => { window.ready = true; }, []);
  return <section data-variant-name={name}>{children}</section>;
}

/** Comes into the page with a press, since a popup that is open from the start would be in the way of all others. Its default is what a person makes of `Own`. */
export function Given({ children }: { children: React.ReactNode }) {
  const [shown, show] = React.useState(false);
  return <section data-variant-name="Given"><button className="show" onClick={() => show(true)}>Show</button> {shown && children}</section>;
}

/** A part of the page with a mode of its own, and room on every side. A popup goes into it with `portal={{ container }}`. */
export function Placed({ children }: { children: (container: HTMLElement) => React.ReactNode }) {
  const [box, setBox] = React.useState<HTMLElement | null>(null);
  return (
    <section data-variant-name="Placed">
      <div className="placed" data-bui-mode="dark" ref={setBox}>{box && children(box)}</div>
    </section>
  );
}
