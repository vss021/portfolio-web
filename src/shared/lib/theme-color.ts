/**
 * Colours the browser's own bar (mobile browsers, installed apps) like the top
 * of the page: the dashboard's top bar, or the public site's background. Reads
 * the live tokens, so it follows the chosen theme rather than the device's.
 * index.html sets the same colours before first paint.
 */
export const syncThemeColor = (): void => {
  const root = document.documentElement;
  const token = root.classList.contains("site") ? "--background" : "--chrome";
  const value = getComputedStyle(root).getPropertyValue(token).trim();
  if (value) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", `hsl(${value})`);
};
