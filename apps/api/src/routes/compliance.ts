import { termsAcceptances, type Db } from "@levra/db";
import { termsAcceptRequest, termsMessage, type EligibilityResponse, type TermsAcceptResponse } from "@levra/shared/api";
import { and, eq } from "drizzle-orm";
import { Hono, type Context } from "hono";
import { getAddress, isAddress, type Address, type PublicClient } from "viem";
import { ApiHttpError, upstream } from "../errors";

export type ComplianceOptions = {
  /** The terms version users must accept. Changing it asks everyone to accept again. Without it only the region is checked (D-123). */
  termsVersion?: string;
  /** Request header with the visitor's ISO country code, set by the CDN in front of the API, for example `cf-ipcountry`. */
  countryHeader?: string;
  /** ISO 3166-1 alpha-2 codes, upper case, refused on every chain. Decided with counsel (X-10). */
  blockedCountries: Set<string>;
  /** More codes refused on one chain only, keyed by chain ID, for example the D-73 list on Base and X Layer. */
  blockedCountriesByChain?: Map<number, Set<string>>;
  /** Request header with the visitor's region inside the country, for example Cloudflare's `cf-region-code`. */
  regionHeader?: string;
  /** ISO 3166-2 codes, upper case, for example `UA-43` for Crimea (D-42). */
  blockedRegions?: Set<string>;
};

/** Reads a comma-separated list of ISO 3166-1 alpha-2 codes. A typo stops the API at start rather than letting a country in. */
export function countryList(name: string, value: string | undefined): Set<string> {
  const codes = (value ?? "").split(",").map((c) => c.trim().toUpperCase()).filter(Boolean);
  const bad = codes.filter((c) => !/^[A-Z]{2}$/.test(c));
  if (bad.length > 0) throw new Error(`${name} must list two-letter country codes, not: ${bad.join(", ")}`);
  return new Set(codes);
}

export type Compliance = {
  /** Without a chain, only the list shared by every chain applies. */
  regionBlocked(c: Context, chainId?: number): boolean;
  country(c: Context): string | null;
  accepted(address: Address): Promise<boolean>;
  /**
   * Throws REGION_BLOCKED or TERMS_NOT_ACCEPTED for the chain the position or deposit is on. Used before opening a
   * position or depositing, never before closing.
   */
  require(c: Context, address: Address, chainId: number): Promise<void>;
};

export function createCompliance(db: Db, opts: ComplianceOptions): Compliance {
  const country = (c: Context) => {
    if (!opts.countryHeader) return null;
    const v = c.req.header(opts.countryHeader)?.trim().toUpperCase();
    return v && /^[A-Z]{2}$/.test(v) ? v : null;
  };
  // With a block list and a header to read, a request without a country is refused: it did not come through the CDN.
  /**
   * The visitor's ISO 3166-2 region. Cloudflare documents the region code as the part after the country (`TX`); a value
   * that already has the country prefix is taken as it is. The exact format is not verified on a live request yet.
   */
  const region = (c: Context) => {
    if (!opts.regionHeader) return null;
    const v = c.req.header(opts.regionHeader)?.trim().toUpperCase();
    if (!v || !/^[A-Z0-9-]{1,10}$/.test(v)) return null;
    if (/^[A-Z]{2}-/.test(v)) return v;
    const cc = country(c);
    return cc ? `${cc}-${v}` : null;
  };
  const regionBlocked = (c: Context, chainId?: number) => {
    const blockedRegions = opts.blockedRegions ?? new Set<string>();
    const chainCountries = chainId === undefined ? undefined : opts.blockedCountriesByChain?.get(chainId);
    const anyCountries = opts.blockedCountries.size > 0 || (chainCountries?.size ?? 0) > 0;
    if (!anyCountries && blockedRegions.size === 0) return false;
    const cc = country(c);
    if (anyCountries && (cc === null || opts.blockedCountries.has(cc) || chainCountries?.has(cc) === true)) return true;
    const rc = region(c);
    // Without a region the country decides: a region list narrows a country, it cannot refuse every visitor of it.
    return rc !== null && blockedRegions.has(rc);
  };
  const { termsVersion } = opts;
  const accepted = async (address: Address) =>
    termsVersion !== undefined &&
    (
      await db
        .select({ a: termsAcceptances.address })
        .from(termsAcceptances)
        .where(and(eq(termsAcceptances.address, address.toLowerCase()), eq(termsAcceptances.termsVersion, termsVersion)))
    ).length > 0;

  return {
    regionBlocked,
    country,
    accepted,
    async require(c, address, chainId) {
      if (regionBlocked(c, chainId)) throw new ApiHttpError("REGION_BLOCKED", "Levra is not available in your region.");
      if (termsVersion === undefined) return;
      if (!(await upstream(() => accepted(address)))) throw new ApiHttpError("TERMS_NOT_ACCEPTED", `Accept the terms of use (version ${termsVersion}) first.`);
    },
  };
}

/** Region and terms (BE-52). Smart wallets can accept too: viem checks ERC-1271 and ERC-6492 signatures on chain. */
export function complianceRoutes(db: Db, client: PublicClient, compliance: Compliance, opts: ComplianceOptions & { termsVersion: string }) {
  const app = new Hono();

  app.get("/v1/eligibility", async (c) => {
    const raw = c.req.query("address");
    if (raw !== undefined && !isAddress(raw, { strict: false })) throw new ApiHttpError("BAD_REQUEST", "Not an address.");
    const chain = c.req.query("chainId");
    if (chain !== undefined && !/^[1-9][0-9]{0,9}$/.test(chain)) throw new ApiHttpError("BAD_REQUEST", "Not a chain ID.");
    const blocked = compliance.regionBlocked(c, chain === undefined ? undefined : Number(chain));
    return c.json({
      eligible: !blocked,
      reason: blocked ? "REGION_BLOCKED" : null,
      termsVersion: opts.termsVersion,
      termsAccepted: raw === undefined ? null : await upstream(() => compliance.accepted(getAddress(raw))),
    } satisfies EligibilityResponse);
  });

  app.post("/v1/terms/accept", async (c) => {
    const parsed = termsAcceptRequest.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) throw new ApiHttpError("BAD_REQUEST", "Expected an address, a terms version and a signature.");
    if (compliance.regionBlocked(c)) throw new ApiHttpError("REGION_BLOCKED", "Levra is not available in your region.");
    const { termsVersion, signature } = parsed.data;
    if (termsVersion !== opts.termsVersion) throw new ApiHttpError("BAD_REQUEST", `The current terms are version ${opts.termsVersion}.`);
    const address = getAddress(parsed.data.address);
    const valid = await upstream(() => client.verifyMessage({ address, message: termsMessage(termsVersion, address), signature }));
    if (!valid) throw new ApiHttpError("UNAUTHORIZED", "The signature does not match the terms text for this address.");

    const acceptedAt = new Date();
    await upstream(() =>
      db
        .insert(termsAcceptances)
        .values({ address: address.toLowerCase(), termsVersion, signature, country: compliance.country(c), acceptedAt })
        .onConflictDoNothing(),
    );
    const [row] = await upstream(() =>
      db.select().from(termsAcceptances).where(and(eq(termsAcceptances.address, address.toLowerCase()), eq(termsAcceptances.termsVersion, termsVersion))),
    );
    return c.json({ accepted: true, acceptedAt: Math.floor((row?.acceptedAt ?? acceptedAt).getTime() / 1000) } satisfies TermsAcceptResponse);
  });

  return app;
}
