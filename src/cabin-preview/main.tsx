import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import CabinPreview from "./CabinPreview";
createRoot(document.getElementById("cabin-root")!).render(
  <StrictMode>
    <CabinPreview />
  </StrictMode>,
);
