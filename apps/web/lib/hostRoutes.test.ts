import { describe, expect, it } from "vitest";
import { hostRoute } from "./hostRoutes";

describe("hostRoute", () => {
  it("shows the landing at the root of the bare domain and www", () => {
    expect(hostRoute("levra.finance", "/", "")).toEqual({ kind: "rewrite", path: "/landing" });
    expect(hostRoute("www.levra.finance", "/", "")).toEqual({ kind: "rewrite", path: "/landing" });
  });

  it("sends app pages on the landing domain to the app domain with the query kept", () => {
    expect(hostRoute("levra.finance", "/monad/markets", "?x=1")).toEqual({ kind: "redirect", url: "https://app.levra.finance/monad/markets?x=1" });
    expect(hostRoute("www.levra.finance", "/exit", "")).toEqual({ kind: "redirect", url: "https://app.levra.finance/exit" });
  });

  it("serves the app on the app domain and sends /landing to the landing domain", () => {
    expect(hostRoute("app.levra.finance", "/", "")).toEqual({ kind: "next" });
    expect(hostRoute("app.levra.finance", "/exit", "")).toEqual({ kind: "next" });
    expect(hostRoute("app.levra.finance", "/landing", "")).toEqual({ kind: "redirect", url: "https://levra.finance" });
  });

  it("keeps both on localhost and previews, and ignores the port and case", () => {
    expect(hostRoute("localhost:3000", "/landing", "")).toEqual({ kind: "next" });
    expect(hostRoute("levra-git-x.vercel.app", "/monad/markets", "")).toEqual({ kind: "next" });
    expect(hostRoute("Levra.Finance:443", "/", "")).toEqual({ kind: "rewrite", path: "/landing" });
  });
});
