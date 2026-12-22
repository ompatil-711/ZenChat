export const THEME_KEY = "theme";
export const SYSTEM_DARK = "(prefers-color-scheme: dark)";

/** Runs in <head> before the first paint, so a dark-theme visitor never sees a white flash. */
export const themeScript = `(function(){var t;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}if(t!=="light"&&t!=="dark")t=matchMedia("${SYSTEM_DARK}").matches?"dark":"light";document.documentElement.dataset.theme=t})()`;
