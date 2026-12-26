"use client";
import * as React from "react";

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
  return (
    <li>
      <a
        className="bui-pagination-link"
        data-icon={icon ? "" : undefined}
        aria-label={label}
        {...(to ? { href: `#page-${to}` } : { role: "link", "aria-disabled": true })}
      >
        {children}
      </a>
    </li>
  );
}

type PagesProps = { page: number; count: number; steps?: "text" | "icons" | "ends" | "none" } & React.ComponentProps<"nav">;

/* The words of the previous and next step hide on phones; their labels stay. */
function Pages({ page, count, steps = "text", children, ...props }: PagesProps) {
  const back = page > 1 ? page - 1 : undefined;
  const next = page < count ? page + 1 : undefined;
  const icon = steps !== "text";
  return (
    <nav className="bui-pagination" aria-label="Pagination" {...props}>
      <ul className="bui-pagination-list">
        {steps === "ends" && <Step to={back && 1} label="First page" icon><DoubleArrow back /></Step>}
        {steps !== "none" && <Step to={back} label="Previous page" icon={icon}><Arrow back />{!icon && <span className="bui-pagination-text">Previous</span>}</Step>}
        {visible(page, count).map((n, i) => (
          <li key={i}>
            {n === "gap" ? <span className="bui-pagination-gap" aria-hidden="true">…</span> : (
              <a className="bui-pagination-link" href={`#page-${n}`} aria-label={`Page ${n}`} aria-current={n === page ? "page" : undefined}>{n}</a>
            )}
          </li>
        ))}
        {steps !== "none" && <Step to={next} label="Next page" icon={icon}>{!icon && <span className="bui-pagination-text">Next</span>}<Arrow /></Step>}
        {steps === "ends" && <Step to={next && count} label="Last page" icon><DoubleArrow /></Step>}
      </ul>
      {children}
    </nav>
  );
}

export const Default = () => <Pages page={3} count={10} />;

export const Simple = () => <Pages page={2} count={5} steps="none" />;

export const IconSteps = () => <Pages page={5} count={12} steps="icons" />;

export const FirstAndLast = () => <Pages page={2} count={9} steps="ends" />;

export const Outline = () => <Pages page={3} count={5} steps="icons" data-variant="outline" />;

export const Small = () => <Pages page={5} count={12} steps="icons" data-size="small" />;

export const FirstPage = () => <Pages page={1} count={12} />;

export const LastPage = () => <Pages page={12} count={12} />;

export const PreviousAndNext = () => (
  <nav className="bui-pagination" aria-label="Pagination" data-variant="outline">
    <span className="bui-pagination-status">Page 2 of 5</span>
    <ul className="bui-pagination-list">
      <Step to={1} label="Previous page"><Arrow back />Previous</Step>
      <Step to={3} label="Next page">Next<Arrow /></Step>
    </ul>
  </nav>
);

// Without page addresses the steps are buttons, and the status says what changed.
// With aria-disabled the button in use keeps focus on the first and last page.
export function RowsPerPage() {
  const total = 128;
  const [size, setSize] = React.useState(20);
  const [page, setPage] = React.useState(1);
  const count = Math.ceil(total / size);
  return (
    <nav className="bui-pagination" aria-label="Pagination" data-variant="outline">
      <label className="bui-pagination-size">
        Rows per page
        <span className="bui-native-select" data-size="small">
          <select className="bui-input" value={size} onChange={(event) => { setSize(Number(event.target.value)); setPage(1); }}>
            {[10, 20, 50].map((n) => <option key={n}>{n}</option>)}
          </select>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
        </span>
      </label>
      <span className="bui-pagination-status" role="status">{(page - 1) * size + 1} to {Math.min(page * size, total)} of {total}</span>
      <ul className="bui-pagination-list">
        <li><button type="button" className="bui-pagination-link" data-icon="" aria-label="Previous page" aria-disabled={page === 1} onClick={() => setPage(Math.max(1, page - 1))}><Arrow back /></button></li>
        <li><button type="button" className="bui-pagination-link" data-icon="" aria-label="Next page" aria-disabled={page === count} onClick={() => setPage(Math.min(count, page + 1))}><Arrow /></button></li>
      </ul>
    </nav>
  );
}

export const RightToLeft = () => <div dir="rtl"><Pages page={5} count={12} steps="icons" /></div>;
