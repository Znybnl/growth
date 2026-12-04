import { createRoot } from "react-dom/client";
import { DemoExplorer } from "../../../../../../../apps/landing-page/src/components/marketing/demo-explorer";

const mount = document.querySelector("[data-demo-explorer]");
if (mount) {
  // Lock the example fields before the browser can accept any input.
  const fillExample = () => {
    for (const [label, value] of [["Prénom de démonstration", "Camille"], ["E-mail de démonstration", "camille@exemple.test"]]) {
      const field = mount.querySelector(`input[aria-label="${label}"]`);
      if (field && !field.readOnly) {
        field.readOnly = true;
        field.value = value;
      }
    }
  };
  new MutationObserver(fillExample).observe(mount, { childList: true, subtree: true });
  createRoot(mount).render(<DemoExplorer compact />);
}
