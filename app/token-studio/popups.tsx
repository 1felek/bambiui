import type { ReactNode } from "react";

/*
 * Popups drawn open and in place, so their tokens can be tuned without reopening them.
 * Plain markup with Base UI's own state attributes; the live variants sit next to it.
 */
type ItemProps = { of: string; children: ReactNode; [state: `data-${string}`]: string | undefined };
const Item = ({ of, children, ...state }: ItemProps) => <div className={`bui-${of}-item`} {...state}>{children}</div>;

const list = (of: string, more?: ReactNode) => <div className={`bui-${of}-popup`}>
  <div className={`bui-${of}-group-label`}>Group label</div>
  <Item of={of}>Item</Item><Item of={of} data-highlighted="">Highlighted</Item><Item of={of} data-disabled="">Disabled</Item>
  {more}
</div>;

const sheet = (of: string, title: string, text: string, action: string) => <div className={`bui-${of}-popup`} style={of === "drawer" ? { height: "auto" } : undefined}>
  <div className={`bui-${of}-title`}>{title}</div><p className={`bui-${of}-description`}>{text}</p>
  <div className={`bui-${of}-actions`}><span className="bui-button" data-variant="ghost">Cancel</span><span className={`bui-button${of === "alert-dialog" ? " bui-alert-dialog-confirm" : ""}`}>{action}</span></div>
</div>;

const toast = (title: string, type?: string) => <div className="bui-toast" style={{ height: "auto", width: "min(100%, var(--bui-toast-width))" }}>
  <div className="bui-toast-content">
    <div className="bui-toast-text"><div className="bui-toast-title" data-type={type}>{title}</div><p className="bui-toast-description">You can keep editing.</p></div>
    <span className="bui-toast-action">Undo</span><span className="bui-toast-close" style={{ textAlign: "center" }}>×</span>
  </div>
</div>;

export const openPopups: Record<string, ReactNode> = {
  select: list("select"),
  combobox: list("combobox"),
  autocomplete: list("autocomplete"),
  menu: list("menu", <><div className="bui-menu-separator" /><Item of="menu" data-tone="danger">Danger</Item><Item of="menu" data-tone="danger" data-highlighted="">Danger highlighted</Item></>),
  dialog: sheet("dialog", "Save your changes?", "Your latest edits are lost if you close without saving.", "Save"),
  "alert-dialog": sheet("alert-dialog", "Delete this project?", "This removes its files for everyone.", "Delete"),
  drawer: sheet("drawer", "Filters", "Swipe it away or press Escape to close.", "Done"),
  popover: <div className="bui-popover-popup"><div className="bui-popover-title">Last release</div><p className="bui-popover-description">Yesterday, three changes.</p></div>,
  "preview-card": <div className="bui-preview-card-popup"><strong className="bui-preview-card-title">Base UI</strong><span className="bui-preview-card-description">Unstyled, accessible React components.</span></div>,
  tooltip: <div className="bui-tooltip-popup">A short hint</div>,
  toast: <>{toast("Draft saved")}{toast("Project created", "success")}{toast("Could not save", "error")}</>,
  "navigation-menu": <div className="bui-navigation-menu-popup" style={{ width: "auto", height: "auto" }}><div className="bui-navigation-menu-content">
    {[["Tokens", "Color, spacing, shape and type."], ["Components", "Styles for every Base UI part."]].map(([title, text]) => <div className="bui-navigation-menu-link" key={title}>
      <span className="bui-navigation-menu-link-title">{title}</span><span className="bui-navigation-menu-link-description">{text}</span></div>)}
  </div></div>,
};
