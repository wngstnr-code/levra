import { NextResponse, type NextRequest } from "next/server";

/** The bare domain shows the landing; app.levra.finance (and every other host) keeps the app at its root. */
const LANDING_HOSTS = new Set(["levra.finance", "www.levra.finance"]);

export function proxy(req: NextRequest) {
  const host = (req.headers.get("host") ?? "").split(":")[0]!;
  if (LANDING_HOSTS.has(host)) return NextResponse.rewrite(new URL("/landing", req.url));
  return NextResponse.next();
}

export const config = { matcher: "/" };
