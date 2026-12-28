"use client";
import { ScrollArea } from "../scroll-area";

const releases = ["Version 8 adds a drawer.", "Version 7 adds code entry.", "Version 6 fixes focus in menus.", "Version 5 adds toasts.", "Version 4 adds a toolbar.", "Version 3 adds tabs."];

const List = ({ wide }: { wide?: boolean }) => (
  <div style={wide ? { width: 480 } : undefined}>
    {releases.map((release) => <p key={release} className="bui-scroll-area-text">{release}</p>)}
  </div>
);

export const Default = () => <ScrollArea scrollbars="vertical"><List /></ScrollArea>;

export const Horizontal = () => (
  <ScrollArea scrollbars="horizontal">
    <p className="bui-scroll-area-text" style={{ whiteSpace: "nowrap" }}>{releases.join(" ")}</p>
  </ScrollArea>
);

export const BothScrollbars = () => <ScrollArea><List wide /></ScrollArea>;

export const FadedEdges = () => <ScrollArea scrollbars="vertical" fade><List /></ScrollArea>;
