export const themes = {
  "paper-light": "Paper Light",
  "terminal-dark": "Terminal Dark",
  "tactile-pop": "Tactile Pop",
  "editorial-warm": "Editorial Warm",
  "midnight-indigo": "Midnight Indigo",
} as const;

export type Theme = keyof typeof themes;

export const APP_CONFIG = {
  APP_ID: "60",
  APP_SLUG: "passgen",
  APP_NAME: "Offline Passphrase & Entropy Lab",
  APP_SHORT_NAME: "PassGen",
  APP_TAGLINE: "Generate cryptographic WebCrypto diceware passphrases, API secrets, and audit password crack times offline.",
  CATEGORY: "utilities",
  DEFAULT_THEME: "terminal-dark" as Theme,
};
