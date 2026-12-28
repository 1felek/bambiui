"use client";
import * as React from "react";
import { Toast as Base } from "@base-ui/react/toast";
import { cx } from "./cx";

/** Around the app, with one `ToastViewport` in it. */
export const ToastProvider = Base.Provider;
/** Gives `add`, `update`, `promise` and `close` to what is inside the provider. */
export const useToastManager = Base.useToastManager;
/** The same outside of React: give it to the provider as `toastManager`. */
export const createToastManager = Base.createToastManager;

export type ToastProps = Base.Root.Props;
/** One toast. Its children stand in a row. */
export const Toast = React.forwardRef<HTMLDivElement, ToastProps>(function Toast({ className, children, ...props }, ref) {
  return (
    <Base.Root ref={ref} className={cx("bui-toast", className)} {...props}>
      <Base.Content className="bui-toast-content">{children}</Base.Content>
    </Base.Root>
  );
});

export type ToastTextProps = React.ComponentPropsWithoutRef<"div">;
/** Holds the title above the description. */
export const ToastText = React.forwardRef<HTMLDivElement, ToastTextProps>(function ToastText({ className, ...props }, ref) {
  return <div ref={ref} className={cx("bui-toast-text", className)} {...props} />;
});

export type ToastTitleProps = Base.Title.Props;
/** The toast's own title, unless it has children. */
export const ToastTitle = React.forwardRef<HTMLHeadingElement, ToastTitleProps>(function ToastTitle({ className, ...props }, ref) {
  return <Base.Title ref={ref} className={cx("bui-toast-title", className)} {...props} />;
});

export type ToastDescriptionProps = Base.Description.Props;
/** The toast's own description, unless it has children. */
export const ToastDescription = React.forwardRef<HTMLParagraphElement, ToastDescriptionProps>(function ToastDescription({ className, ...props }, ref) {
  return <Base.Description ref={ref} className={cx("bui-toast-description", className)} {...props} />;
});

export type ToastActionProps = Base.Action.Props;
/** The button of the toast's `actionProps`. Without them it draws nothing. */
export const ToastAction = React.forwardRef<HTMLButtonElement, ToastActionProps>(function ToastAction({ className, ...props }, ref) {
  return <Base.Action ref={ref} className={cx("bui-toast-action", className)} {...props} />;
});

export type ToastCloseProps = Base.Close.Props;
export const ToastClose = React.forwardRef<HTMLButtonElement, ToastCloseProps>(function ToastClose({ className, children = "×", ...props }, ref) {
  return <Base.Close ref={ref} className={cx("bui-toast-close", className)} aria-label="Dismiss" {...props}>{children}</Base.Close>;
});

export type ToastViewportProps = Omit<Base.Viewport.Props, "children"> & {
  /** Draws a toast in another way, with a `Toast` around it. */
  children?: ((toast: Base.Root.ToastObject) => React.ReactNode) | undefined;
  /** Props of the portal, such as `container`. */
  portal?: Base.Portal.Props | undefined;
};
/** Where the toasts show, with its portal. */
export const ToastViewport = React.forwardRef<HTMLDivElement, ToastViewportProps>(function ToastViewport({ className, children = plain, portal, onFocus, onBlur, ...props }, ref) {
  const { toasts } = Base.useToastManager();
  const before = React.useRef<HTMLElement | null>(null);

  // Base UI returns focus only after F6. When a toast that had focus is removed, this returns it after Tab or a click too.
  React.useEffect(() => {
    if (document.activeElement !== document.body) return;
    before.current?.focus({ preventScroll: true });
    before.current = null;
  }, [toasts]);

  return (
    <Base.Portal {...portal}>
      <Base.Viewport
        ref={ref}
        className={cx("bui-toast-viewport", className)}
        onFocus={(event) => {
          onFocus?.(event);
          const { currentTarget, relatedTarget } = event;
          if (relatedTarget instanceof HTMLElement && !currentTarget.contains(relatedTarget)) before.current = relatedTarget;
        }}
        onBlur={(event) => {
          onBlur?.(event);
          const { currentTarget, target, relatedTarget } = event;
          // Focus went elsewhere, so it stays there. If the target is still active, only the window changed.
          if (!currentTarget.contains(relatedTarget) && document.activeElement !== target) before.current = null;
        }}
        {...props}
      >
        {toasts.map((toast) => <React.Fragment key={toast.id}>{children(toast)}</React.Fragment>)}
      </Base.Viewport>
    </Base.Portal>
  );
});

const plain = (toast: Base.Root.ToastObject) => (
  <Toast toast={toast}>
    <ToastText>
      <ToastTitle />
      <ToastDescription />
    </ToastText>
    <ToastAction />
    <ToastClose />
  </Toast>
);
