import logo from "@/assets/brand/gridtogether-logo.png";
import "./brand-logo.css";

/** Shared, original brand artwork. Keep its colors and proportions intact. */
export function BrandLogo() {
  return <img className="gridtogether-logo" src={logo} alt="GridTogether" draggable={false} />;
}
