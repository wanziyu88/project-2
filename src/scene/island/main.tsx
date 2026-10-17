import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import IslandPreview from "./IslandPreview";

createRoot(document.getElementById("island-root")!).render(
  <StrictMode>
    <IslandPreview />
  </StrictMode>,
);
