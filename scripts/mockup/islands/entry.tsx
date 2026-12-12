import { createRoot, type Root } from "react-dom/client";
import { islands } from "@/components/islands/registry";
const roots: Root[] = [];
(window as any).mountIslands = (root: HTMLElement) => {
  roots.splice(0).forEach((r) => r.unmount());
  root.querySelectorAll<HTMLElement>("[data-island]").forEach((el) => {
    const C = (islands as any)[el.dataset.island!];
    if (!C) return;
    const r = createRoot(el);
    r.render(<C {...JSON.parse(el.dataset.props || "{}")} />);
    roots.push(r);
  });
};
