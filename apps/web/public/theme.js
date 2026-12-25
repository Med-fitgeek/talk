// The theme, set before the first paint (ADR 0020): a plain script in the head, so that a chosen
// theme never flashes the other one. The profile holds the choice; its copy here is only what can
// be read synchronously.
(() => {
  const KEY = "talk-theme";
  const BACKGROUNDS = { light: "#ffffff", dark: "#100f0e" };
  const device = window.matchMedia("(prefers-color-scheme: dark)");

  function stored() {
    try {
      return window.localStorage.getItem(KEY);
    } catch {
      // Storage refused: the device's theme.
      return null;
    }
  }

  function apply(choice) {
    const theme =
      choice === "light" || choice === "dark" ? choice : device.matches ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
      meta.setAttribute("content", BACKGROUNDS[theme]);
    }
  }

  apply(stored());
  device.addEventListener("change", () => {
    apply(stored());
  });

  window.talkTheme = (choice) => {
    try {
      if (choice === "auto") window.localStorage.removeItem(KEY);
      else window.localStorage.setItem(KEY, choice);
    } catch {
      // Applied for this visit only.
    }
    apply(choice);
  };
})();
