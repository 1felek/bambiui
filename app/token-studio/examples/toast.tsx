"use client";
import * as React from "react";
import { Toast } from "@base-ui/react/toast";

type Manager = ReturnType<typeof Toast.useToastManager>;

function Shell({ label, show }: { label: string; show: (manager: Manager) => void }) {
  return (
    <Toast.Provider>
      <ShowToast label={label} show={show} />
      <Toast.Portal>
        <ToastList />
      </Toast.Portal>
    </Toast.Provider>
  );
}

function ShowToast({ label, show }: { label: string; show: (manager: Manager) => void }) {
  const manager = Toast.useToastManager();
  return (
    <button type="button" className="bui-button" data-variant="outline" onClick={() => show(manager)}>
      {label}
    </button>
  );
}

function ToastList() {
  const { toasts } = Toast.useToastManager();
  const before = React.useRef<HTMLElement | null>(null);
  const empty = toasts.length === 0;

  // When the last toast closes, Base UI returns focus to people who came with F6. This does it for those who came with Tab.
  React.useEffect(() => {
    if (!empty) return;
    before.current?.focus({ preventScroll: true });
    before.current = null;
  }, [empty]);

  return (
    <Toast.Viewport
      className="bui-toast-viewport"
      onFocus={({ currentTarget, relatedTarget }) => {
        if (relatedTarget instanceof HTMLElement && !currentTarget.contains(relatedTarget)) before.current = relatedTarget;
      }}
      onBlur={({ currentTarget, target, relatedTarget }) => {
        // Another window took over when the target is still active.
        if (!currentTarget.contains(relatedTarget) && document.activeElement !== target) before.current = null;
      }}
    >
      {toasts.map((toast) => (
        <Toast.Root key={toast.id} toast={toast} className="bui-toast">
          <Toast.Content className="bui-toast-content">
            <div className="bui-toast-text">
              <Toast.Title className="bui-toast-title" />
              <Toast.Description className="bui-toast-description" />
            </div>
            <Toast.Action className="bui-toast-action" />
            <Toast.Close className="bui-toast-close" aria-label="Dismiss">×</Toast.Close>
          </Toast.Content>
        </Toast.Root>
      ))}
    </Toast.Viewport>
  );
}

export const Default = () => (
  <Shell label="Show toast" show={(manager) => manager.add({ title: "Draft saved", description: "You can keep editing." })} />
);

export const Success = () => (
  <Shell label="Success" show={(manager) => manager.add({ type: "success", title: "Project created" })} />
);

export const Error = () => (
  <Shell label="Error" show={(manager) => manager.add({ type: "error", priority: "high", title: "Could not save", description: "Check your connection." })} />
);

export const WithAction = () => (
  <Shell
    label="With action"
    show={(manager) => {
      const id = manager.add({ title: "Project archived", actionProps: { children: "Undo", onClick: () => manager.close(id) } });
    }}
  />
);

export const Promise = () => (
  <Shell
    label="Promise"
    show={(manager) =>
      void manager.promise(new globalThis.Promise<void>((done) => setTimeout(done, 1500)), {
        loading: { title: "Uploading" },
        success: { title: "Upload finished" },
        error: { title: "Upload failed" },
      })
    }
  />
);

export const StaysUntilClosed = () => (
  <Shell label="Stays open" show={(manager) => manager.add({ title: "Update ready", description: "Reload to use it.", timeout: 0 })} />
);
