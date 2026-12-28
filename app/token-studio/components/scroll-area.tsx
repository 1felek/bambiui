"use client";
import * as React from "react";
import { ScrollArea as Base } from "@base-ui/react/scroll-area";
import { cx } from "./cx";

export type ScrollAreaProps = Base.Root.Props & {
  /** Only this bar. Left out, there is one for each direction in which the content does not fit. */
  scrollbars?: "vertical" | "horizontal" | undefined;
  /** The content fades out at the top and bottom while there is more. */
  fade?: boolean | undefined;
  /** Props of the element that scrolls, such as a `ref`, or `role: "region"` with an `aria-label`. */
  viewport?: Base.Viewport.Props | undefined;
};
/** A box that scrolls, with bars of its own. Give it a size with `style` or `className`. */
export const ScrollArea = React.forwardRef<HTMLDivElement, ScrollAreaProps>(function ScrollArea({ className, children, scrollbars, fade, viewport, ...props }, ref) {
  return (
    <Base.Root ref={ref} className={cx("bui-scroll-area", className)} {...props}>
      <Base.Viewport data-fade={fade || undefined} {...viewport} className={cx("bui-scroll-area-viewport", viewport?.className)}>
        <Base.Content className="bui-scroll-area-content">{children}</Base.Content>
      </Base.Viewport>
      {scrollbars !== "horizontal" && <Scrollbar orientation="vertical" />}
      {scrollbars !== "vertical" && <Scrollbar orientation="horizontal" />}
      <Base.Corner />
    </Base.Root>
  );
});

function Scrollbar({ orientation }: { orientation: "vertical" | "horizontal" }) {
  return (
    <Base.Scrollbar className="bui-scroll-area-scrollbar" orientation={orientation}>
      <Base.Thumb className="bui-scroll-area-thumb" />
    </Base.Scrollbar>
  );
}
