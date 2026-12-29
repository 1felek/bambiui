"use client";
import { Button } from "../components/bui/button";
import { Toast, ToastAction, ToastClose, ToastProvider, ToastText, ToastTitle, ToastViewport, useToastManager } from "../components/bui/toast";
import { Case, note, Placed, pressed, root } from "../kit";

function Show({ label, title }: { label: string; title: string }) {
  const { add } = useToastManager();
  return <Button onClick={() => add({ title, timeout: 0, actionProps: { children: "Undo", onClick: () => note("undo") }, onClose: () => note("closed", title) })}>{label}</Button>;
}
/** The text of its actions is in the page, not in the call. */
function Plain() {
  const { add } = useToastManager();
  return <Button onClick={() => add({ title: "Sent", timeout: 0 })}>Send</Button>;
}

export default function Page() {
  return (
    <>
      <Case name="Own">
        <ToastProvider>
          <Show label="Archive" title="Archived" />
          <ToastViewport>
            {(toast) => <Toast ref={root} className="own" onPointerDown={pressed} toast={toast}><ToastText><ToastTitle /><i>Just now</i></ToastText><ToastAction /><ToastClose>Hide</ToastClose></Toast>}
          </ToastViewport>
        </ToastProvider>
      </Case>
      <Case name="StaysUntilClosed"><ToastProvider><Show label="Stays open" title="Sent" /><ToastViewport /></ToastProvider></Case>
      <Case name="Locked"><ToastProvider><Plain /><ToastViewport>{(toast) => <Toast toast={toast}><ToastTitle /><ToastAction>Free</ToastAction><ToastAction disabled onClick={() => note("Disabled")}>Off</ToastAction><ToastAction data-readonly="">Fixed</ToastAction></Toast>}</ToastViewport></ToastProvider></Case>
      <Placed>{(container) => <ToastProvider><Show label="Here" title="Moved" /><ToastViewport portal={{ container }} /></ToastProvider>}</Placed>
    </>
  );
}
