"use client";
import type * as React from "react";
import { ScrollArea } from "@base-ui/react/scroll-area";

const releases = ["Version 8 adds a drawer.", "Version 7 adds code entry.", "Version 6 fixes focus in menus.", "Version 5 adds toasts.", "Version 4 adds a toolbar.", "Version 3 adds tabs."];

type AreaProps = { vertical?: boolean; horizontal?: boolean; fade?: boolean; children: React.ReactNode };

function Area({ vertical, horizontal, fade, children }: AreaProps) {
  return (
    <ScrollArea.Root className="bui-scroll-area">
      <ScrollArea.Viewport className="bui-scroll-area-viewport" data-fade={fade || undefined}>
        <ScrollArea.Content className="bui-scroll-area-content">{children}</ScrollArea.Content>
      </ScrollArea.Viewport>
      {vertical && (
        <ScrollArea.Scrollbar className="bui-scroll-area-scrollbar">
          <ScrollArea.Thumb className="bui-scroll-area-thumb" />
        </ScrollArea.Scrollbar>
      )}
      {horizontal && (
        <ScrollArea.Scrollbar className="bui-scroll-area-scrollbar" orientation="horizontal">
          <ScrollArea.Thumb className="bui-scroll-area-thumb" />
        </ScrollArea.Scrollbar>
      )}
      <ScrollArea.Corner />
    </ScrollArea.Root>
  );
}

const List = ({ wide }: { wide?: boolean }) => (
  <div style={wide ? { width: 480 } : undefined}>
    {releases.map((release) => <p key={release} className="bui-scroll-area-text">{release}</p>)}
  </div>
);

export const Default = () => <Area vertical><List /></Area>;

export const Horizontal = () => (
  <Area horizontal>
    <p className="bui-scroll-area-text" style={{ whiteSpace: "nowrap" }}>{releases.join(" ")}</p>
  </Area>
);

export const BothScrollbars = () => <Area vertical horizontal><List wide /></Area>;

export const FadedEdges = () => <Area vertical fade><List /></Area>;
