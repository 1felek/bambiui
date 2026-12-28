"use client";
import * as React from "react";
import { Avatar, AvatarFallback } from "../avatar";
import { Button } from "../button";
import { Empty, EmptyActions, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "../empty";

const Icon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 16 16" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={path} />
  </svg>
);
const folder = "M2 12.5v-9h4l1.5 2H14v7z";
const search = "M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9M10.5 10.5l3 3";
const cloud = "M4.5 12.5a3 3 0 0 1-.3-6 4 4 0 0 1 7.6.6 2.7 2.7 0 0 1-.3 5.4z";

export const Default = () => (
  <Empty>
    <EmptyMedia variant="icon"><Icon path={folder} /></EmptyMedia>
    <EmptyHeader>
      <EmptyTitle>No projects yet</EmptyTitle>
      <EmptyDescription>Create one to start sharing files.</EmptyDescription>
    </EmptyHeader>
    <EmptyActions>
      <Button>New project</Button>
      <Button variant="outline">Import</Button>
    </EmptyActions>
  </Empty>
);

export const Outline = () => (
  <Empty variant="outline">
    <EmptyMedia variant="icon"><Icon path={cloud} /></EmptyMedia>
    <EmptyHeader>
      <EmptyTitle>Nothing uploaded</EmptyTitle>
      <EmptyDescription>Files up to 50 MB work best.</EmptyDescription>
    </EmptyHeader>
    <EmptyActions><Button variant="outline">Choose files</Button></EmptyActions>
  </Empty>
);

export const Filled = () => (
  <Empty variant="filled">
    <EmptyHeader>
      <EmptyTitle>You are all caught up</EmptyTitle>
      <EmptyDescription>New comments show up here.</EmptyDescription>
    </EmptyHeader>
  </Empty>
);

export const Small = () => (
  <Empty variant="outline" size="small">
    <EmptyHeader>
      <EmptyTitle>No notes</EmptyTitle>
      <EmptyDescription>Only you can see notes.</EmptyDescription>
    </EmptyHeader>
  </Empty>
);

export function NoResults() {
  const [query, setQuery] = React.useState("harbour");
  return (
    <Empty variant="outline">
      <EmptyMedia><Icon path={search} /></EmptyMedia>
      <EmptyHeader role="status">
        <EmptyTitle>{query ? `No results for “${query}”` : "Search is clear"}</EmptyTitle>
        <EmptyDescription>{query ? "Check the spelling or try fewer words." : "All 24 projects are listed again."}</EmptyDescription>
      </EmptyHeader>
      <EmptyActions>
        <Button variant="soft" onClick={() => setQuery(query ? "" : "harbour")}>{query ? "Clear search" : "Search again"}</Button>
      </EmptyActions>
    </Empty>
  );
}

export const WithAvatars = () => (
  <Empty>
    <EmptyMedia aria-hidden="true">
      {["DA", "EK", "MT"].map((initials) => (
        <Avatar key={initials}><AvatarFallback>{initials}</AvatarFallback></Avatar>
      ))}
    </EmptyMedia>
    <EmptyHeader>
      <EmptyTitle>Work with your team</EmptyTitle>
      <EmptyDescription>People you invite can comment right away.</EmptyDescription>
    </EmptyHeader>
    <EmptyActions><Button>Invite people</Button></EmptyActions>
  </Empty>
);
