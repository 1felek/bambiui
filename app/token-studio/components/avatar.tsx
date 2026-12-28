"use client";
import * as React from "react";
import { Avatar as Base } from "@base-ui/react/avatar";
import { cx } from "./cx";

export type AvatarProps = Base.Root.Props;
/** Beside the person's name it only decorates: then give it `aria-hidden`. */
export const Avatar = React.forwardRef<HTMLSpanElement, AvatarProps>(function Avatar({ className, ...props }, ref) {
  return <Base.Root ref={ref} className={cx("bui-avatar", className)} {...props} />;
});

export type AvatarImageProps = Base.Image.Props;
/** It appears once it has loaded. `keepMounted` loads it in place, as a framework's image given with `render` needs. */
export const AvatarImage = React.forwardRef<HTMLImageElement, AvatarImageProps>(function AvatarImage({ className, ...props }, ref) {
  return <Base.Image ref={ref} className={cx("bui-avatar-image", className)} {...props} />;
});

export type AvatarFallbackProps = Base.Fallback.Props;
/** Shown until the image is there, and when it cannot load. */
export const AvatarFallback = React.forwardRef<HTMLSpanElement, AvatarFallbackProps>(function AvatarFallback({ className, ...props }, ref) {
  return <Base.Fallback ref={ref} className={cx("bui-avatar-fallback", className)} {...props} />;
});
