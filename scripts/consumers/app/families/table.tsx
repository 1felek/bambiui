"use client";
import * as React from "react";
import { Checkbox } from "../components/bui/checkbox";
import { Table, TableBar, TableDetail, TableIconButton, TableLayout, TableSort, TableStatus } from "../components/bui/table";
import { Case, note, pressed, root } from "../kit";

const walks = [{ name: "Lake", km: 14 }, { name: "Hills", km: 9 }];

function Sorted() {
  const [order, setOrder] = React.useState<"asc" | "desc" | false>(false);
  const rows = order ? walks.toSorted((a, b) => (order === "asc" ? a.km - b.km : b.km - a.km)) : walks;
  return (
    <Table caption="Walks by length" striped>
      <thead><tr><th scope="col">Walk</th><th scope="col" aria-sort={order ? (order === "asc" ? "ascending" : "descending") : undefined}><TableSort sorted={order} onClick={() => { const next = order === "asc" ? "desc" : "asc"; note("own", next); setOrder(next); }}>Km</TableSort></th></tr></thead>
      <tbody>{rows.map((walk) => <tr key={walk.name}><th scope="row">{walk.name}</th><td data-align="end">{walk.km}</td></tr>)}</tbody>
    </Table>
  );
}
function Picked() {
  const [picked, setPicked] = React.useState<string[]>([]);
  const all = picked.length === walks.length;
  return (
    <TableLayout>
      <Table caption="Walks to pick">
        <thead><tr><th scope="col" data-fit=""><Checkbox aria-label="All walks" checked={all} indeterminate={!all && picked.length > 0} onCheckedChange={(on) => setPicked(on ? walks.map((walk) => walk.name) : [])} /></th><th scope="col">Walk</th></tr></thead>
        <tbody>{walks.map(({ name }) => <tr key={name} data-selected={picked.includes(name) ? "" : undefined}><td data-fit=""><Checkbox aria-label={name} checked={picked.includes(name)} onCheckedChange={(on) => setPicked(on ? [...picked, name] : picked.filter((other) => other !== name))} /></td><td>{name}</td></tr>)}</tbody>
      </Table>
      <TableBar><TableStatus role="status">{picked.length} picked</TableStatus></TableBar>
    </TableLayout>
  );
}
function Opened() {
  const [open, setOpen] = React.useState(false);
  return <Table caption="Walks with details"><tbody><tr><td data-fit=""><TableIconButton aria-label="About Lake" aria-expanded={open} onClick={() => setOpen(!open)}>›</TableIconButton></td><td>Lake</td></tr>{open && <tr><TableDetail colSpan={2}>Flat all the way.</TableDetail></tr>}</tbody></Table>;
}

export default function Page() {
  return (
    <>
      <Case name="Own"><Table ref={root} className="own" onPointerDown={pressed} caption={<>Walks <i>near you</i></>} density="compact" lines="both"><tbody><tr><th scope="row">Lake</th><td>14 km</td></tr></tbody></Table></Case>
      <Case name="Sortable"><Sorted /></Case>
      <Case name="SelectableRows"><Picked /></Case>
      <Case name="ExpandableRows"><Opened /></Case>
      <Case name="Plain"><TableIconButton aria-label="About Hills">›</TableIconButton></Case>
      <Case name="Disabled"><TableIconButton aria-label="About Hills" disabled onClick={() => note("Disabled")}>›</TableIconButton></Case>
      <Case name="ReadOnly"><TableIconButton aria-label="About Hills" data-readonly="">›</TableIconButton></Case>
    </>
  );
}
