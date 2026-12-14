import { createRoot } from "react-dom/client";
import "../../app/src/site.css";
import "../../app/src/tools.css";

export function mount(Page: () => unknown) {
  const el = document.getElementById("root");
  if (!el) return;
  const C = Page as unknown as () => JSX.Element;
  createRoot(el).render(<C />);
}
