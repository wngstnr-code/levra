/** The landing lives on the bare domain, the app on its own subdomain (D-122, #234). */
export const LANDING_HOSTS = new Set(["levra.finance", "www.levra.finance"]);
export const APP_HOST = "app.levra.finance";
export const LANDING_ORIGIN = "https://levra.finance";
export const APP_ORIGIN = `https://${APP_HOST}`;

export type HostRoute = { kind: "next" } | { kind: "rewrite"; path: string } | { kind: "redirect"; url: string };

/**
 * Where a request goes, from its host and path.
 * - Landing hosts serve only the landing: `/` (and `/landing`) show it, every other page goes to the same path and
 *   query on the app domain.
 * - The app domain sends `/landing` to the landing domain.
 * - Any other host (localhost, Vercel previews) serves both, so the landing stays testable at `/landing`.
 * Static files never reach this: the proxy matcher skips them.
 */
export function hostRoute(host: string, pathname: string, search: string): HostRoute {
  const bare = host.split(":")[0]!.toLowerCase();
  if (LANDING_HOSTS.has(bare)) {
    if (pathname === "/" || pathname === "/landing") return { kind: "rewrite", path: "/landing" };
    return { kind: "redirect", url: `${APP_ORIGIN}${pathname}${search}` };
  }
  if (bare === APP_HOST && (pathname === "/landing" || pathname.startsWith("/landing/"))) return { kind: "redirect", url: LANDING_ORIGIN };
  return { kind: "next" };
}
