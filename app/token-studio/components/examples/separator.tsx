"use client";
import { Separator } from "../separator";

export const Default = () => (
  <div>
    <span>Docs</span>
    <Separator />
    <span>Releases</span>
  </div>
);

export const Vertical = () => (
  <div style={{ display: "flex", alignItems: "center" }}>
    <span>Docs</span>
    <Separator orientation="vertical" />
    <span>Releases</span>
  </div>
);
