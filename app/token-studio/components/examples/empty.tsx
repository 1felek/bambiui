"use client";
import * as React from "react";
import { Avatar } from "@base-ui/react/avatar";
import { Button } from "@base-ui/react/button";

const Icon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 16 16" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={path} />
  </svg>
);
const folder = "M2 12.5v-9h4l1.5 2H14v7z";
const search = "M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9M10.5 10.5l3 3";
const cloud = "M4.5 12.5a3 3 0 0 1-.3-6 4 4 0 0 1 7.6.6 2.7 2.7 0 0 1-.3 5.4z";

export const Default = () => (
  <div className="bui-empty">
    <div className="bui-empty-media" data-variant="icon"><Icon path={folder} /></div>
    <div className="bui-empty-header">
      <h3 className="bui-empty-title">No projects yet</h3>
      <p className="bui-empty-description">Create one to start sharing files.</p>
    </div>
    <div className="bui-empty-actions">
      <Button className="bui-button">New project</Button>
      <Button className="bui-button" data-variant="outline">Import</Button>
    </div>
  </div>
);

export const Outline = () => (
  <div className="bui-empty" data-variant="outline">
    <div className="bui-empty-media" data-variant="icon"><Icon path={cloud} /></div>
    <div className="bui-empty-header">
      <h3 className="bui-empty-title">Nothing uploaded</h3>
      <p className="bui-empty-description">Files up to 50 MB work best.</p>
    </div>
    <div className="bui-empty-actions"><Button className="bui-button" data-variant="outline">Choose files</Button></div>
  </div>
);

export const Filled = () => (
  <div className="bui-empty" data-variant="filled">
    <div className="bui-empty-header">
      <h3 className="bui-empty-title">You are all caught up</h3>
      <p className="bui-empty-description">New comments show up here.</p>
    </div>
  </div>
);

export const Small = () => (
  <div className="bui-empty" data-variant="outline" data-size="small">
    <div className="bui-empty-header">
      <h3 className="bui-empty-title">No notes</h3>
      <p className="bui-empty-description">Only you can see notes.</p>
    </div>
  </div>
);

export function NoResults() {
  const [query, setQuery] = React.useState("harbour");
  return (
    <div className="bui-empty" data-variant="outline">
      <div className="bui-empty-media"><Icon path={search} /></div>
      <div className="bui-empty-header" role="status">
        <h3 className="bui-empty-title">{query ? `No results for “${query}”` : "Search is clear"}</h3>
        <p className="bui-empty-description">{query ? "Check the spelling or try fewer words." : "All 24 projects are listed again."}</p>
      </div>
      <div className="bui-empty-actions">
        <Button className="bui-button" data-variant="soft" onClick={() => setQuery(query ? "" : "harbour")}>{query ? "Clear search" : "Search again"}</Button>
      </div>
    </div>
  );
}

export const WithAvatars = () => (
  <div className="bui-empty">
    <div className="bui-empty-media" aria-hidden="true">
      {["DA", "EK", "MT"].map((initials) => (
        <Avatar.Root className="bui-avatar" key={initials}><Avatar.Fallback className="bui-avatar-fallback">{initials}</Avatar.Fallback></Avatar.Root>
      ))}
    </div>
    <div className="bui-empty-header">
      <h3 className="bui-empty-title">Work with your team</h3>
      <p className="bui-empty-description">People you invite can comment right away.</p>
    </div>
    <div className="bui-empty-actions"><Button className="bui-button">Invite people</Button></div>
  </div>
);
