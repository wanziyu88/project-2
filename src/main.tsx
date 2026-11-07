// Keep marketing and workspace styles in separate page loads.
const params = new URLSearchParams(window.location.search);
if (params.has("space")) {
  document.documentElement.lang = "zh-CN";
  document.title = "GridTogether · 一起，让想法生长";
  import("./workspace-main");
} else {
  document.documentElement.lang = "en";
  document.title = "GridTogether — Make Every Effort Visible";
  import("./landing/main");
}
export {};
