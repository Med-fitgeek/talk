export {};

declare global {
  interface Window {
    /** public/theme.js: applies a theme and remembers it for the next opening. */
    talkTheme?: (choice: "auto" | "light" | "dark") => void;
  }
}
