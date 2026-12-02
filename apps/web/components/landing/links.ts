/** The web app lives on its own domain; the landing sends people there. Set NEXT_PUBLIC_APP_URL to point elsewhere. */
export const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://app.levra.finance").replace(/\/$/, "");

export const appLink = (path: string) => `${APP_URL}${path}`;
