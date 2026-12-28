"use client";
import { Button } from "../button";
import { ToastProvider, ToastViewport, useToastManager } from "../toast";

type Manager = ReturnType<typeof useToastManager>;
type ShellProps = { label: string; show: (manager: Manager) => void };

const Shell = (props: ShellProps) => (
  <ToastProvider>
    <ShowToast {...props} />
    <ToastViewport />
  </ToastProvider>
);

function ShowToast({ label, show }: ShellProps) {
  const manager = useToastManager();
  return <Button variant="outline" onClick={() => show(manager)}>{label}</Button>;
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
