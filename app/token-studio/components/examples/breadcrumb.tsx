"use client";
import * as React from "react";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbMenuButton, BreadcrumbPage, BreadcrumbSeparator, BreadcrumbText } from "../breadcrumb";
import { Menu, MenuLinkItem, MenuPopup, MenuTrigger } from "../menu";

function Home() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 7.5 8 3l5.5 4.5M4 6.5V13h8V6.5" />
    </svg>
  );
}

/** Every step but the last is a link. Steps can also be any element, such as a menu. */
function Trail({ steps, separator }: { steps: React.ReactNode[]; separator?: React.ReactNode }) {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        {steps.map((step, i) => (
          <React.Fragment key={i}>
            {i > 0 && <BreadcrumbSeparator>{separator}</BreadcrumbSeparator>}
            <BreadcrumbItem>
              {typeof step !== "string" ? step
                : i === steps.length - 1 ? <BreadcrumbPage><BreadcrumbText>{step}</BreadcrumbText></BreadcrumbPage>
                : <BreadcrumbLink href="#up"><BreadcrumbText>{step}</BreadcrumbText></BreadcrumbLink>}
            </BreadcrumbItem>
          </React.Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

function Pages({ label, children, pages }: { label?: string; children: React.ReactNode; pages: string[] }) {
  return (
    <Menu>
      <MenuTrigger render={<BreadcrumbMenuButton />} aria-label={label}>{children}</MenuTrigger>
      <MenuPopup align="start">
        {pages.map((page) => <MenuLinkItem href="#page" key={page}>{page}</MenuLinkItem>)}
      </MenuPopup>
    </Menu>
  );
}

export const Default = () => <Trail steps={["Projects", "Forest house", "Invoices"]} />;

export const SlashSeparator = () => <Trail steps={["Projects", "Forest house", "Invoices"]} separator="/" />;

export const DotSeparator = () => <Trail steps={["Projects", "Forest house", "Invoices"]} separator="·" />;

export const WithIcons = () => (
  <Trail steps={[<BreadcrumbLink href="#home" key="home"><Home />Home</BreadcrumbLink>, "Forest house", "Invoices"]} />
);

export const IconOnlyHome = () => (
  <Trail steps={[<BreadcrumbLink href="#home" aria-label="Home" key="home"><Home /></BreadcrumbLink>, "Forest house", "Invoices"]} />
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
