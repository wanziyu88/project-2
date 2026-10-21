import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import BoxHousePreview from "./BoxHousePreview";
createRoot(document.getElementById("boxhouse-root")!).render(
  <StrictMode>
    <BoxHousePreview />
  </StrictMode>,
);
