/** Where the visitor's light or dark choice is kept in the browser. */
export const themeStorageKey = "kolam-site-theme";

/**
 * Runs in <head> before the page paints: applies a stored choice, so a returning visitor never
 * sees the other mode first. Without one the page follows the system setting through CSS.
 */
export const themeScript = `try{var m=localStorage.getItem("${themeStorageKey}");if(m==="light"||m==="dark")document.documentElement.setAttribute("data-mode",m)}catch(e){}`;
