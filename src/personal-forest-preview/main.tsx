import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import ForestPreview from "./ForestPreview";
createRoot(document.getElementById("personal-forest-root")!).render(
  <StrictMode>
    <ForestPreview />
  </StrictMode>,
);
