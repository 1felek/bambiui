"use client";
import * as React from "react";
import { Menu } from "@base-ui/react/menu";

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="m6 4 4 4-4 4" />
    </svg>
  );
}

function Home() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 7.5 8 3l5.5 4.5M4 6.5V13h8V6.5" />
    </svg>
  );
}

/** Every step but the last is a link. Steps can also be any element, such as a menu. */
function Trail({ steps, separator = <Chevron /> }: { steps: React.ReactNode[]; separator?: React.ReactNode }) {
  return (
    <nav className="bui-breadcrumb" aria-label="Breadcrumb">
      <ol className="bui-breadcrumb-list">
        {steps.map((step, i) => (
          <React.Fragment key={i}>
            {i > 0 && <li className="bui-breadcrumb-separator" role="presentation" aria-hidden="true">{separator}</li>}
            <li className="bui-breadcrumb-item">
              {typeof step !== "string" ? step
                : i === steps.length - 1 ? <span className="bui-breadcrumb-page" aria-current="page"><span className="bui-breadcrumb-text">{step}</span></span>
                : <a className="bui-breadcrumb-link" href="#up"><span className="bui-breadcrumb-text">{step}</span></a>}
            </li>
          </React.Fragment>
        ))}
      </ol>
    </nav>
  );
}

function Pages({ label, children, pages }: { label?: string; children: React.ReactNode; pages: string[] }) {
  return (
    <Menu.Root>
      <Menu.Trigger className="bui-breadcrumb-menu" aria-label={label}>{children}</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className="bui-positioner" sideOffset={6} align="start">
          <Menu.Popup className="bui-menu-popup">
            {pages.map((page) => (
              <Menu.LinkItem className="bui-menu-item" href="#page" key={page} style={{ color: "inherit", textDecoration: "none" }}>{page}</Menu.LinkItem>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

export const Default = () => <Trail steps={["Projects", "Forest house", "Invoices"]} />;

export const SlashSeparator = () => <Trail steps={["Projects", "Forest house", "Invoices"]} separator="/" />;

export const DotSeparator = () => <Trail steps={["Projects", "Forest house", "Invoices"]} separator="·" />;

export const WithIcons = () => (
  <Trail steps={[<a className="bui-breadcrumb-link" href="#home" key="home"><Home />Home</a>, "Forest house", "Invoices"]} />
);

export const IconOnlyHome = () => (
  <Trail steps={[<a className="bui-breadcrumb-link" href="#home" aria-label="Home" key="home"><Home /></a>, "Forest house", "Invoices"]} />
);

export const Collapsed = () => (
  <Trail steps={["Home", <Pages label="Show hidden pages" pages={["Clients", "Forest Ltd", "Projects"]} key="more">…</Pages>, "Forest house", "Invoices"]} />
);

export const WithMenu = () => (
  <Trail
    steps={[
      "Projects",
      <Pages pages={["Harbor studio", "Atlas maps", "Birch clinic"]} key="project">
        Forest house
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
      </Pages>,
      "Invoices",
    ]}
  />
);

export const LongNames = () => <Trail steps={["Projects", "Renovation of the old forest house by the lake", "Invoices from the second half of the year"]} />;

export const RightToLeft = () => (
  <div dir="rtl"><Trail steps={["المشاريع", "بيت الغابة", "الفواتير"]} /></div>
);
