/* What has to be settled before a page first draws, so this file goes first in <head>, without defer. */

/* Her choice of light or dark (js/common.js saves it). Any later and a dark page flashes light on every page turn. */
try {
  const theme = localStorage.getItem("theme");
  if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
} catch (err) { /* storage blocked: the system setting decides, as it does with no saved choice */ }

/* The page turns. The same rule in style.css arrives too late about one time in three (the browser then skips the
   turn). The look of the turn stays in style.css. */
if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "adoptedStyleSheets" in document) {
  const turn = new CSSStyleSheet();
  turn.replaceSync("@view-transition{navigation:auto}");
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, turn];
}
