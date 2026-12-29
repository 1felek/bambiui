import { lazy, StrictMode, Suspense, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";

const pages = import.meta.glob<{ default: ComponentType }>(["./families/*.tsx", "./look.tsx"]);
const page = pages[`.${location.pathname}.tsx`];
const Page = page ? lazy(page) : () => <h1>No page here</h1>;

createRoot(document.getElementById("root")!).render(<StrictMode><Suspense><Page /></Suspense></StrictMode>);
