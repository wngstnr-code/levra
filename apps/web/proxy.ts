import { NextResponse, type NextRequest } from "next/server";
import { hostRoute } from "./lib/hostRoutes";

/** Keeps the landing and the app on their own domains. Temporary (307) until checked live, then 308 (#234). */
export function proxy(req: NextRequest) {
  const route = hostRoute(req.headers.get("host") ?? "", req.nextUrl.pathname, req.nextUrl.search);
  if (route.kind === "rewrite") return NextResponse.rewrite(new URL(route.path, req.url));
  if (route.kind === "redirect") return NextResponse.redirect(route.url, 307);
  return NextResponse.next();
}

// Pages only: Next's own files and anything with a file extension (images, fonts, the cursor, icons) load on any host.
export const config = { matcher: ["/((?!_next/|api/|.*\\..*).*)"] };
