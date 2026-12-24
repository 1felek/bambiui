"use client";
import { useMemo } from "react";
import { files, list, type Design } from "./core.ts";
import "./preview.css";

/** The exported CSS itself, with every component in it, so the preview can't drift from the output. */
export function LiveStyles({ design }: { design: Design }) {
  const css = useMemo(() => files({ ...design, include: list.map(({ id }) => id) }).css, [design]);
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}
