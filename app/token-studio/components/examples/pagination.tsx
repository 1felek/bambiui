"use client";
import * as React from "react";
import { NativeSelect } from "../native-select";
import { Pagination, PaginationGap, PaginationLink, PaginationList, PaginationSize, PaginationStatus, PaginationText, type PaginationProps } from "../pagination";

const Arrow = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d={back ? "m10 4-4 4 4 4" : "m6 4 4 4-4 4"} />
  </svg>
);

const DoubleArrow = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d={back ? "m8 4-4 4 4 4m4-8-4 4 4 4" : "m4 4 4 4-4 4m4-8 4 4-4 4"} />
  </svg>
);

/** The first and last page, the current one and its neighbors. A gap of one page shows that page. */
function visible(page: number, count: number) {
  const near = Array.from({ length: count }, (_, i) => i + 1).filter((n) => n === 1 || n === count || Math.abs(n - page) <= 1);
  return near.flatMap((n, i): (number | "gap")[] => {
    const skipped = n - (near[i - 1] ?? 0) - 1;
    return skipped === 1 ? [n - 1, n] : skipped > 1 ? ["gap", n] : [n];
  });
}

/* A step without a page to go to keeps its place, as a link that is announced as disabled. */
function Step({ to, label, icon, children }: { to: number | undefined; label: string; icon?: boolean; children: React.ReactNode }) {
  return <li><PaginationLink href={`#page-${to}`} disabled={!to} iconOnly={icon} aria-label={label}>{children}</PaginationLink></li>;
}

type PagesProps = { page: number; count: number; steps?: "text" | "icons" | "ends" | "none" } & PaginationProps;

/* The words of the previous and next step hide on phones; their labels stay. */
function Pages({ page, count, steps = "text", children, ...props }: PagesProps) {
  const back = page > 1 ? page - 1 : undefined;
  const next = page < count ? page + 1 : undefined;
  const icon = steps !== "text";
  return (
    <Pagination {...props}>
      <PaginationList>
        {steps === "ends" && <Step to={back && 1} label="First page" icon><DoubleArrow back /></Step>}
        {steps !== "none" && <Step to={back} label="Previous page" icon={icon}><Arrow back />{!icon && <PaginationText>Previous</PaginationText>}</Step>}
        {visible(page, count).map((n, i) => (
          <li key={i}>
            {n === "gap" ? <PaginationGap /> : <PaginationLink href={`#page-${n}`} aria-label={`Page ${n}`} current={n === page}>{n}</PaginationLink>}
          </li>
        ))}
        {steps !== "none" && <Step to={next} label="Next page" icon={icon}>{!icon && <PaginationText>Next</PaginationText>}<Arrow /></Step>}
        {steps === "ends" && <Step to={next && count} label="Last page" icon><DoubleArrow /></Step>}
      </PaginationList>
      {children}
    </Pagination>
  );
}

export const Default = () => <Pages page={3} count={10} />;

export const Simple = () => <Pages page={2} count={5} steps="none" />;

export const IconSteps = () => <Pages page={5} count={12} steps="icons" />;

export const FirstAndLast = () => <Pages page={2} count={9} steps="ends" />;

export const Outline = () => <Pages page={3} count={5} steps="icons" variant="outline" />;

export const Small = () => <Pages page={5} count={12} steps="icons" size="small" />;

export const FirstPage = () => <Pages page={1} count={12} />;

export const LastPage = () => <Pages page={12} count={12} />;

export const PreviousAndNext = () => (
  <Pagination variant="outline">
    <PaginationStatus>Page 2 of 5</PaginationStatus>
    <PaginationList>
      <Step to={1} label="Previous page"><Arrow back />Previous</Step>
      <Step to={3} label="Next page">Next<Arrow /></Step>
    </PaginationList>
  </Pagination>
);

// Without page addresses the steps are buttons, and the status says what changed.
// With aria-disabled the button in use keeps focus on the first and last page.
export function RowsPerPage() {
  const total = 128;
  const [size, setSize] = React.useState(20);
  const [page, setPage] = React.useState(1);
  const count = Math.ceil(total / size);
  return (
    <Pagination variant="outline">
      <PaginationSize>
        Rows per page
        <NativeSelect size="small" value={size} onChange={(event) => { setSize(Number(event.target.value)); setPage(1); }}>
          {[10, 20, 50].map((n) => <option key={n}>{n}</option>)}
        </NativeSelect>
      </PaginationSize>
      <PaginationStatus role="status">{(page - 1) * size + 1} to {Math.min(page * size, total)} of {total}</PaginationStatus>
      <PaginationList>
        <li><PaginationLink render={<button type="button" />} iconOnly aria-label="Previous page" aria-disabled={page === 1} onClick={() => setPage(Math.max(1, page - 1))}><Arrow back /></PaginationLink></li>
        <li><PaginationLink render={<button type="button" />} iconOnly aria-label="Next page" aria-disabled={page === count} onClick={() => setPage(Math.min(count, page + 1))}><Arrow /></PaginationLink></li>
      </PaginationList>
    </Pagination>
  );
}

export const RightToLeft = () => <div dir="rtl"><Pages page={5} count={12} steps="icons" /></div>;
