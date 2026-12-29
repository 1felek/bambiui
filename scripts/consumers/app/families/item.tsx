"use client";
import { Item, ItemActions, ItemChevron, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "../components/bui/item";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "../components/bui/menu";
import { Case, note, pressed, root } from "../kit";

export default function Page() {
  return (
    <>
      <Case name="Own"><ItemGroup divided><li><Item ref={root} className="own" onPointerDown={pressed} variant="outline"><ItemMedia variant="icon">✉</ItemMedia><ItemContent><ItemTitle>Mail</ItemTitle><ItemDescription>Three <i>unread</i></ItemDescription></ItemContent></Item></li></ItemGroup></Case>
      <Case name="LinkItem"><Item render={<a href="#bills" />}><ItemTitle>Bills</ItemTitle><ItemActions render={<span />}><ItemChevron /></ItemActions></Item></Case>
      <Case name="WithMenu"><Item><ItemTitle>Ela</ItemTitle><ItemActions><Menu><MenuTrigger aria-label="More for Ela">⋯</MenuTrigger><MenuPopup><MenuItem>Write</MenuItem></MenuPopup></Menu></ItemActions></Item></Case>
      <Case name="Plain"><Item render={<button type="button" onClick={() => note("own")} />}><ItemTitle>Open</ItemTitle></Item></Case>
      <Case name="Disabled"><Item render={<button type="button" disabled onClick={() => note("Disabled")} />}><ItemTitle>Open</ItemTitle></Item></Case>
      <Case name="ReadOnly"><Item data-readonly="" render={<button type="button" />}><ItemTitle>Open</ItemTitle></Item></Case>
    </>
  );
}
