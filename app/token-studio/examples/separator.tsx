"use client";
import { Separator } from "@base-ui/react/separator";

export const Default = () => (
  <div>
    <span>Docs</span>
    <Separator className="bui-separator" />
    <span>Releases</span>
  </div>
);

export const Vertical = () => (
  <div style={{ display: "flex", alignItems: "center" }}>
    <span>Docs</span>
    <Separator className="bui-separator" orientation="vertical" />
    <span>Releases</span>
  </div>
);
