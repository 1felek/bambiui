"use client";
import * as React from "react";
import { Pagination, PaginationGap, PaginationLink, PaginationList, PaginationStatus, PaginationText } from "../components/bui/pagination";
import { Case, note, pressed, root } from "../kit";

const last = 3;
function Pages() {
  const [page, setPage] = React.useState(1);
  const go = (to: number) => { note("own", to); setPage(to); };
  return (
    <Pagination ref={root} className="own" onPointerDown={pressed} variant="outline" aria-label="Walks">
      <PaginationList>
        <li><PaginationLink render={<button type="button" />} disabled={page === 1} onClick={() => go(page - 1)}><PaginationText>Back</PaginationText></PaginationLink></li>
        <li><PaginationStatus role="status">{page} of {last}</PaginationStatus></li>
        <li><PaginationLink render={<button type="button" />} disabled={page === last} onClick={() => go(page + 1)}>Next</PaginationLink></li>
      </PaginationList>
    </Pagination>
  );
}

export default function Page() {
  return (
    <>
      <Case name="Own"><Pages /></Case>
      <Case name="Default"><Pagination><PaginationList><li><PaginationLink href="#1" iconOnly aria-label="Previous page">‹</PaginationLink></li><li><PaginationLink href="#1" aria-label="Page 1">1</PaginationLink></li><li><PaginationGap /></li><li><PaginationLink href="#9" current aria-label="Page 9">9</PaginationLink></li></PaginationList></Pagination></Case>
      <Case name="Plain"><PaginationLink href="#2" onClick={() => note("plain")}>2</PaginationLink></Case>
      <Case name="Disabled"><PaginationLink href="#2" disabled onClick={() => note("Disabled")}>2</PaginationLink></Case>
      <Case name="ReadOnly"><PaginationLink href="#2" data-readonly="">2</PaginationLink></Case>
    </>
  );
}
