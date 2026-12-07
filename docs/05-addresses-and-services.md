# 05. Addresses and services

All addresses here were taken from official documentation or from the services' own responses, then confirmed to have code on Monad mainnet on 13 October 2026. The binding source for code is `packages/shared/addresses.ts`. If they differ, the code file is right and this document is fixed.

Check every address again before using it to deploy with real money.

## Network

| Item | Value |
|---|---|
| Name | Monad, mainnet |
| Chain ID | 143 |
| Block time | 300 milliseconds |
| Finality | 600 milliseconds |
| Public RPC endpoint used for measurements | `https://rpc2.monad.xyz` |
| Limits of that RPC endpoint | 300 requests per 10 seconds; range of 10,000 blocks for reading events |
| Fee currency | MON |

Production uses a paid RPC endpoint provider. The choice is task BE-15.

## External services on Monad

| Name | Address | Notes |
|---|---|---|
| Morpho (core) | `0xD5D960E8C380B724a48AC59E2DfF1b2CB4a1eAee` | 130 markets, $134.2 million supplied, $117.3 million borrowed |
| Morpho, interest rate model (AdaptiveCurveIrm) | `0x09475a3D6eA8c314c592b1a3799bDE044E2F400F` | The only one we use |
| Morpho, Chainlink oracle factory | `0xC8659Bcd5279DB664Be973aEFd752a5326653739` | Not used; we deploy our own oracle |
| KyberSwap, aggregator router | `0x6131B5fae19EA4f9D964eAc0408E4408b66337b5` | Swap target in the router allowlist |
| Monday Trade, SwapRouter | `0xFE951b693A2FE54BE5148614B109E316B567632F` | Backup for aBIL |
| Monday Trade, QuoterV2 | `0xB97eCD41Aef0F842E773C8F9905919cDE49880C9` | |
| Monday Trade, Factory | `0xC1e98D0A2a58fB8aBd10ccc30a58efff4080Aa21` | |
| Anchored, stock price oracle | `0x037848af338c38e1e0ab722be80bf4c2e612a1f7` | A proxy, can be changed by Anchored |
| Chainlink, wNVDAx-USD | `0x03ffa4673c060339E6a8E5Ba1a12B3301c966bf0` | For reference only; not used |

More Morpho contracts on Monad, taken from the address list in Morpho's own SDK (`morpho-org/sdks`, `packages/morpho-ts/src/addresses.ts`) and confirmed to have code on chain on 13 October 2026:

| Name | Address |
|---|---|
| Morpho vault factory (MetaMorpho v1.1) | `0x33f20973275B2F574488b18929cd7DCBf1AbF275` |
| Morpho Vault V2 factory | `0x8B2F922162FBb60A6a072cC784A2E4168fB0bb0c` |
| Morpho market adapter factory for Vault V2 | `0xa00666E86C7e2FA8d2c78d9481E687e098340180` |
| Morpho public allocator (BluePublicAllocator, for Vault V2 vaults: `vaultV2Factory()` returns the Vault V2 factory, checked on 19 November 2026. It does not serve our MetaMorpho vault) | `0x0A503aB026EFACBC0F7feE7795F34B80b5B9a662` |
| Wrapped MON | `0x3bd359C1119dA7Da1D913D1C4D2B7c461115433A` |

Common infrastructure, confirmed to have code at the usual addresses:

| Name | Address |
|---|---|
| Permit2 | `0x000000000022D473030F116dDEE9F6B43aC78BA3` |
| Multicall3 | `0xcA11bde05977b3631167028862bE2a173976CA11` |
| Safe 1.4.1 singleton | `0x41675C099F32341bf84BFc5382aF534df5C7461a` |
| Safe 1.4.1 L2 singleton | `0x29fcB43b46531BcA003ddC8FCB67FFE91900C762` |
| Safe 1.4.1 proxy factory | `0x4e1DCf7AD4e460CfD30791CCC4F9c8a4f820ec67` |
| Safe app and transaction service | Monad mainnet is supported: `safe-config.safe.global` lists chain 143 with the transaction service `api.safe.global/tx-service/monad` (verified 13 October 2026) |
| Team multisig (`Levra Team`) | `0x5e40f4Be2dEF4900Aa7BBe0eb8B7ba733c1Cf069`, the same address on Base, X Layer and Monad, created on 20 November 2026 in the Safe app and activated on all three by Wangsit. Verified on chain on 20 November 2026 on all three: `getOwners()` = Wangsit `0x49d8ccbbf1c68f4133b860eA8d1FE76f6AD13488`, Dharu `0x5c4Face99DA96A1C8E10AbAcE75851f32C427A68`, Nabil `0xbf8a9a4F0f1547D109088C229DE55B3216658185`; `getThreshold()` = 2; `VERSION()` = 1.5.0 with singleton `0xEdd160fEBBD92E350D4D398fb636302fccd67C7e`; no modules, no guard, nonce 0. Each signer confirmed their own address. Safe supports all three chains (verified on 20 November 2026: `safe-config.safe.global` lists 8453, 196 and 143 with a transaction service). First multisig transaction on Base, signed by Wangsit and Nabil and executed by Wangsit on 20 November 2026: `0x49ce3befe4d95ff9371fd5d1601984391baa2ffd3c5b87fa7b198edd5c3b6926` (block 59857959, status success, Safe nonce now 1). First transaction on X Layer, signed by Wangsit and Dharu and executed by Wangsit on 20 November 2026: `0x00415502890dde867aee07a7a0289ae05fcc8498b45906a111aa93be4c5f78f2` (Safe nonce now 1). All three keys have now signed |
| Domain | `levra.finance`, registered at Hostinger on 20 November 2026, expires 20 November 2027, transfer lock on (read from the registry RDAP). DNS on Cloudflare, free plan, account `levrafinance` Gmail; name servers `clarissa.ns.cloudflare.com` and `nolan.ns.cloudflare.com`, verified on 20 November 2026. Records: `app` (CNAME to Vercel, DNS only, verified on 20 November 2026: Vercel shows Valid Configuration and `https://app.levra.finance` answers 200 on `/markets`). Root (`@`) and `www` (both CNAME to `787b18ca4638528c.vercel-dns-017.com`, DNS only) were added by Wangsit on 2 December 2026 for the landing (D-122). Verified the same day: both resolve on Cloudflare's and Google's DNS over HTTPS, `https://levra.finance` answers 200 with the landing, `https://www.levra.finance` answers 308 to it, plain HTTP goes to HTTPS, each has its own certificate, and `app` and `api` did not change. `api` (A record to the VPS) is Proxied since 27 November 2026 about 11:35 UTC, with `ORIGIN=cloudflare` and the `cf-*` headers in api.env and agent.env (BE-52, D-103): verified the same day, `/v1/health` through the domain answers with `server: cloudflare`, a TLS connection straight to the server's IP is closed, plain HTTP to the IP gets only Caddy's 308 to HTTPS. Since 28 November 2026 about 11:29 UTC `ORIGIN=cloudflare-mtls` with zone-level Authenticated Origin Pulls (our CA "Levra origin pull CA 2026-11-27"; client certificate ends 26 November 2028 11:38:13 UTC, renew before with `deploy/origin-pull.sh --renew`): verified the same day, `/v1/health` through the domain answers 200 with `server: cloudflare`, a TLS connection straight to the IP is closed. The certificate key was deleted from the server after the upload. SSL/TLS mode and minimum TLS version were set by the team in the dashboard, not read back. No email on the domain for now (the team chose not to set up Google Workspace on 20 November 2026) |

Flash loan room: Morpho held about 10.5 million idle USDC on 13 October 2026.

These addresses are in `packages/shared/addresses.ts`. The vault type is decided: MetaMorpho v1.1 (D-24).

## Tokens

| Token | Address | Decimals |
|---|---|---|
| USDC | `0x754704Bc059F8C67012fEd69BC8A327a5aafb603` | 6 |
| AUSD | `0x00000000eFE302BEAA2b3e6e1b18d08D69a9012a` | not read yet |
| USDT0 | `0xe7cd86e13AC4309349f30B3435a9d337750fC82D` | not read yet |
| aQQQ | `0x1446501E886c7f830DB9b494A1890cBCCC072f57` | 18 |
| aHOOD | `0x5a4860adDCc094FcE026384caeEcb1e634DD9af4` | 18 |
| aBIL | `0x4FC5B9f8933597D3ecf84d0611687E1Dc8DD576f` | 18 |
| aNVDA | `0x701193374879131f923532987c7Ef363a91a80eB` | 18 |

Our dollar loan and collateral currency is USDC (D-06), because that is what is available through Aurora Intents. AUSD is not in the Aurora Intents token list.

AUSD and USDT0 are not used. Read their decimals from the network first if they are ever used.

## Exchange (DEX) markets

| Stock | Exchange | Pool ID |
|---|---|---|
| aQQQ | Uniswap v4 | `0xb02cb6d8fa49ff9c9cf7576a231ccf335e33b2be1defa3c7c91b03cf86fcabe9` |
| aHOOD | Uniswap v4 | `0x5a5bd831053340c8f51021866464fc9672314d54eb6e7b92bdb2afa85b3cb80c` |
| aBIL | Monday Trade v3 | `0x158d9dc39a3be0f2ce759deadbf18bae20dcf9d9` |

Verified on 13 October 2026 from aggregator routes for a $100 buy: all three pools pair the stock directly with USDC, and each route is a single hop (answers Q-16).

Still not verified (SC-04):

- No real swap has been sent on mainnet yet.

Verified on 13 October 2026: the aQQQ and aHOOD pools on Uniswap v4 have no hook. Each pool ID equals the hash of (stock token, USDC, fee 9000, tick spacing 90, hook address zero), and a pool ID commits to its hook. The fee of 9000 means each swap pays 0.90% to the pool, so a round trip pays 1.8% in pool fees before any price impact.

Verified on a local fork on 13 October 2026 (`contracts/script/e2e-long.sh`): calldata built by KyberSwap for our router executed from the router through the aQQQ pool in both directions. A long with 50 USDC of margin and 50 USDC borrowed bought 0.13588 aQQQ, and closing it returned 47.44 USDC, so the round trip cost about 2.6% of the $100 position, most of it price impact in the thin pool.

## Anchored oracle

```solidity
function latestPrice(bytes32 priceId) external view returns (PricePayload memory);

struct PricePayload {
    int128 price;
    int128 bestBid;
    int128 bestAsk;
    uint64 feedUpdateTimestamp;
    uint64 publishedAt;
    uint80 roundId;
    Session session;
}

enum Session { UNKNOWN, PRE_MARKET, REGULAR, POST_MARKET, OVERNIGHT, CLOSED }
```

- `priceId` is the `keccak256` of the uppercase symbol, for example `keccak256("QQQ")`.
- Prices have 8 decimals.
- The layout above matches Anchored's own documentation and was read successfully from the live contract on 13 October 2026.
- Every write emits `PriceUpdated(bytes32 indexed priceId, int256 price, int256 bestBid, int256 bestAsk, uint64 feedUpdateTimestamp, uint64 publishedAt, uint80 roundId, Session session)`, topic `0x2e2fc593...c07f`. Verified on 13 October 2026: the topic matches the signature, and logs filtered by `priceId` read back to at least 29 September 2026 through `rpc2.monad.xyz` in 10,000 block ranges. QQQ showed about 5 updates per 10,000 blocks. The oracle logger (BE-03) uses these logs, so its history starts weeks back instead of on the day it is started.

What Anchored's documentation says about the oracle (read on 13 October 2026, not independently verified unless marked):

| Topic | Details |
|---|---|
| `price` | Midpoint of best bid and best ask |
| Freshness | Use `feedUpdateTimestamp` (time of the source quote). `publishedAt` only says when the value was written on chain |
| Delay | The source quote can be about 15 minutes delayed |
| Heartbeat | 10 minutes by default |
| Suggested max age | 1,500 seconds (25 minutes) as a lower bound, before any product buffer |
| Write rules | `price`, `bestBid`, `bestAsk` must be positive, and `bestBid` cannot exceed `bestAsk` |
| `CLOSED` | The oracle carries the last price forward. `feedUpdateTimestamp` does not advance while closed |
| Other reads | `latestPriceNoOlderThan(priceId, maxAge)`, `latestPrices(priceIds)`, `latestPricesNoOlderThan(priceIds, maxAge)`, `isSupportedPriceId`, `hasPrice`, `description` |
| Read errors | `PriceIdNotFound`, `PriceNotAvailable`, `PriceTooOld` |
| Who writes | An operator role held by Anchored's backend |
| Same address on | Ethereum, Monad and Base |

Read from chain on 13 October 2026 (verified): the oracle is an upgradeable proxy. Implementation `0x8745912828473e9bef9d843ce8629bee3dcb9fec`, proxy admin `0xd9b74950dd514ed6086e4fa403d323338fedd5f0`.

Consequence for our design: `ISessionOracle.snapshot()` and the API expose `publishedAt`. Staleness should be judged on `feedUpdateTimestamp` while the market is open. This is an open decision (Q-22).

### Oracle outage since 19 November 2026 (D-121)

Read on chain on 2 December 2026, about 04:30 UTC:

| Fact | Value | Status |
|---|---|---|
| Last write on Monad | QQQ: `feedUpdateTimestamp` 19 November 2026 13:09 UTC, `publishedAt` 13:26 UTC, round 15849, session `PRE_MARKET`. Every price ID stopped together (PROGRESS blockers) | Verified onchain |
| Publisher `0x61094e6ac4285f18961db65927e0f8b3756379a2` | Nonce 559326 on Monad, unchanged since the stop, balance 131.8 MON. So it is not gas | Verified onchain |
| Same proxy on Base and Ethereum | Code is deployed and QQQ is registered (`isSupportedPriceId` true), but `hasPrice` is false: Anchored has never published there, although its docs list the same proxy for Ethereum, Monad and Base | Verified onchain |
| Notice from Anchored | None found in its docs (`docs.anchored.finance`, Stock Oracle page) or on `anchored.finance/stocks`, which still lists the Monad stocks | Checked on 2 December 2026. The cause is not known |

### Market sessions

From Anchored's documentation, and confirmed by two weeks of oracle writes (BE-03, see 04 and `docs/reports/oracle-2026-10-13.md`). Times are US Eastern Time.

| Session | Hours |
|---|---|
| Overnight | 8:00 PM to 4:00 AM |
| Pre-market | 4:00 AM to 9:30 AM |
| Regular | 9:30 AM to 4:00 PM |
| After-hours | 4:00 PM to 8:00 PM |

Trading runs from Sunday evening to Friday evening. It stops on weekends and US market holidays, and there may be pauses of a few minutes between sessions. One stock can also be halted during a corporate action such as a dividend or a stock split. So the weekly close is Friday 8:00 PM and the weekly open is Sunday 8:00 PM. The oracle logger (BE-03) still has to confirm what the oracle reports at each of these moments.

## Morpho interface we use

| Function | Used for | Needs user authorization |
|---|---|---|
| `createMarket(marketParams)` | Create a market; anyone may | - |
| `supplyCollateral(marketParams, assets, onBehalf, data)` | Supply collateral | No |
| `withdrawCollateral(marketParams, assets, onBehalf, receiver)` | Withdraw collateral | Yes |
| `borrow(marketParams, assets, shares, onBehalf, receiver)` | Borrow | Yes |
| `repay(marketParams, assets, shares, onBehalf, data)` | Repay | No |
| `supply`, `withdraw` | Lend stock to the short market | Withdraw: yes |
| `flashLoan(token, assets, data)` | Flash loan, no fee | - |
| `liquidate(marketParams, borrower, seizedAssets, repaidShares, data)` | Liquidation | - |
| `setAuthorization(authorized, isAuthorized)` | Grant or revoke router authorization | - |
| `setAuthorizationWithSig(authorization, signature)` | Same, with a signature | - |
| `position(id, user)`, `market(id)`, `idToMarketParams(id)` | Read | - |

`marketParams` contains `loanToken`, `collateralToken`, `oracle`, `irm`, `lltv`.

## Our deployment on Monad mainnet

Staging deployment of 13 October 2026 (SC-15). Verified by reading the contracts back from the chain. The binding source is `contracts/deployments/monad.json`, and `packages/shared` exports it as `monadDeployment`.

| Item | Value |
|---|---|
| `MarginRouter` | `0xf5585feA7aeDC5e148201052f73139111810aA88`, deployed on 22 November 2026 (SC-87) by the deployer `0x7C7b...47D0`, blocks 124423028 to 124423041, over the live risk manager and markets. KyberSwap only, fee 10 bps and keeper fee 30 bps to the team Safe, router keeper `0x469a...f474`. Sourcify exact match |
| Previous router | `0xa3F19ac30Be34028D9a0CaAcaF00c0b7295Fc2E6` (13 October 2026). Still works and can close positions; listed under `previousRouters` in the deployment file. Its fee recipient stays `0x7029...1855`. No keeper since 22 November 2026 (tx `0x941f42e87019cc5ce9a39b9b1c9beaf735f74310adc168f8cdff56de68436470`) |
| `RiskManager` | `0xe8A2088020Ea61B77e33Df953abcc4004d9FC74F` |
| `Lens` | `0x92Da4B8c28FE980aAd902b0824aef5D90d6BCBF7` since 22 November 2026 (bound to the new router; Sourcify exact match). The previous lens `0xd3835f7bd58BFBE59Eae6210Bf7257405aF72cb8` reads the old router |
| `Liquidator` | `0x56d40aCD99F1537f2ecfCD6ba7B1E879F9aaFd39` |
| USDC vault | `0xfB99A7E3f5571baA363d67F7823bb354cfd95447`, `Levra USDC` (`lvUSDC`), MetaMorpho v1.1 from Morpho's factory. Caps: 10,000 USDC for QQQ, 5,000 for HOOD, 20,000 for BIL. Fee 10%, timelock 1 day. Curator and guardian not set. Cost 0.73 MON in 11 transactions. A deposit was charged 674,482 gas and a full redeem 517,582 gas |
| Markets | QQQ, HOOD and BIL long, QQQ and HOOD short. IDs and oracles are in the deployment file |
| Owner | Timelock `0xf1F6C17660Fa513A42565746a73C654886bd14Dd` since 25 November 2026 (old router, new router, risk manager, liquidator), the vault the team Safe. Read on chain on 25 November 2026: owner the timelock, no pending owner; neither the deployer nor `0x7029...1855` holds a timelock role. Handover run on 22 November 2026 (blocks 124422598 to 124422619, 0.224 MON): timelock `0xf1F6C17660Fa513A42565746a73C654886bd14Dd` (2 day delay, the team Safe is proposer, executor and canceller, admin only itself; Sourcify exact match), the Safe set as guardian, the old router, risk manager and liquidator pending to the timelock, the vault pending to the Safe. The new router is pending to the same timelock. Read on chain the same day. The Safe scheduled `acceptOwnership` (operation `0x15a2a8a3f7cff2f6b1c0e7b557214f25f2ee8816c2b56ddb40469455662fef66`) and accepted the vault on 22 November 2026 (`0x9358eebc3a6e218d89cd42e9c5aeeb0468793434b43e73edfa687132b4fb65b3`), and executed it on 25 November 2026 (`0x86c6513f7080f07a2112ef1a50ced6ac0b6cbefadab8044a9d10ed59a37bc7ce`, block 125215422) |
| Deployer for new deployments | `0x7C7b6639d9cb9Eb691de0Eb90146ff77cde947D0`, a new wallet used only to deploy (Base, X Layer, the Monad router of SC-87). Read on 20 November 2026: 0.0029971 ETH on Base, 0.019988 OKB on X Layer, 6.5778 MON on Monad, nonce 0 on all three. It owns nothing: every contract it deployed belongs to a timelock or the team Safe since 25 November 2026 |
| Keeper, calendar poster, oracle age poster (since 21 November 2026) | New keys made on the VPS by Dharu (BE-55), files only on the server. Router keeper `0x469ab4F20dcDcD470b89A829783B5bbd5c64f474`, `Liquidator` keeper `0xE36EafE2cC96F256B80E7952DFFBe916f0d64a6A`, calendar poster `0xd166D46a4e61daC99e87472B76423A9C379274Fb`, oracle age poster `0xaec389DfC7D6F5CaB30e7D761206D989f7F6ed19`. Granted by Wangsit with `make set-roles-monad` and the two old keepers removed, all on 21 November 2026 (hashes in PROGRESS). The MON of the old wallets was moved to the new ones by Dharu | Verified onchain on 21 November 2026: `isKeeper` true for the new keepers and false for the old ones, both posters read back, balances moved |
| Keeper, calendar poster, oracle age poster (14 October to 21 November 2026, replaced) | Keys made on 14 October 2026 with the BE-55 script and stored only on Railway's keeper service. Granted by Wangsit on 14 October 2026 with `make set-roles-monad` in blocks 113204418 to 113204447; verified by reading `isKeeper` on the router and the `Liquidator` and `calendarPoster()` and `oracleAgePoster()` on `RiskManager`. Funded by Wangsit on 14 October 2026 (10 MON each, about 20 MON for the calendar poster); verified by balance, and every keeper reports healthy on `/v1/status`. First transaction: `setNextCloseAt` by the calendar poster, `0xc2047d91042f4a88ed234c923810897fff91241af3a86c452ad2cd048c241199`. Oracle age poster `0x33B03c6e569e06938D59F1232ef5070646F0146d`, calendar poster `0x745356C469FcE1372B4C2259332f5251130d4a5b`, router keeper (protector) `0x3BcB6A6c1d21d229bF8d5Ea5524b3d1aEe3b841e`, `Liquidator` keeper `0x22ea6605a7D5246b1F05831632DC8172125A5C18`. `make set-roles-monad` grants them |
| Block before the first transaction | 113046434 |
| Cost | 25 transactions, 18,325,235 gas charged, 1.87 MON at a gas price of 102 gwei |
| Source code verified | All nine contracts, exact match, on Sourcify (`sourcify.dev`) and on the Sourcify instance behind MonadVision (`sourcify-api-monad.blockvision.org`). Not submitted to Monadscan |

## Off-chain services

### KyberSwap, aggregator API

| Item | Value |
|---|---|
| Find a route | `GET https://aggregator-api.kyberswap.com/monad/api/v1/routes?tokenIn=…&tokenOut=…&amountIn=…` |
| Build the calldata | `POST https://aggregator-api.kyberswap.com/monad/api/v1/route/build` |
| Client ID | Request header `x-client-id` |

Verified on 13 October 2026:

- Finding a route works with any text as the client ID. We used `levra`.
- Building calldata works when `sender` and `recipient` are a contract that holds no funds. The request body was `routeSummary`, `sender`, `recipient` and `slippageTolerance` (in basis points). The answer has `routerAddress` (the router above), `data` (about 3,600 bytes for a one-hop route), `amountOut`, `gas` and `transactionValue`.

Also verified on a local fork on 13 October 2026:

- The built calldata executes from our router, for buying and for selling.
- The calldata carries its own minimum return, derived from the `slippageTolerance` sent when building. If the pool moved more than that, the swap reverts with "Return amount is not enough" before our own check. So the user's slippage setting must be passed to the build request.
- The build request is refused with "wallets invalid" for some addresses. The well-known first account of a local node is one of them.
- Verified on 13 October 2026 against the mainnet deployment: the build request accepts the mainnet router (`0xa3F19ac30Be34028D9a0CaAcaF00c0b7295Fc2E6`) as sender and recipient. Quotes for aQQQ, aHOOD and aBIL from the staging API built calldata for it.

Observed on 13 October 2026 (BE-04): a full depth run sends 33 route requests in 18 seconds, with a 300 ms pause between requests, and got no 429. The client (now in `packages/swap`, BE-96) reports a 429 as `RATE_LIMITED`, and the depth keeper counts them in its heartbeat.

From KyberSwap's documentation (read on 14 October 2026, "Rate Limits & Client ID"): the public aggregator API allows 3 requests per second. Client ID whitelisting is no longer offered for the aggregator; higher limits come with an API key, sent as `X-Api-Key` to the gateway at `https://api.kyberswap.com/swap/` (`GET /routes`, `POST /route/build`), requested from business@kyber.network. Not stated: whether the limit counts per IP or per client ID, the gateway's limits, and the gateway path for Monad. Not verified by us.

Observed on 14 October 2026: from Railway, quotes got 429 most of the time (Nabil, about 2 of 3 tries), while 6 quick route requests from Dharu's machine all passed. One open quote sends a route request and two mid price probes at once, then a build, so a single quote already reaches the 3 per second limit. Since then the client starts requests at least 350 ms apart and retries once, 1 second after a 429; the API budget is 12 calls at once plus 60 a minute (BE-51, initial proposal). `KYBER_API_KEY` sends the key when we have one; the gateway path for Monad is not verified.

How the backend uses it (`packages/swap`, before BE-96 `packages/kyber`): `price()` asks for a route only; `quote()` also builds the calldata with our router as sender and recipient and the user's slippage; a route whose `routerAddress` is not the allowed swap target is refused. The DEX mid price is the average of a 10 USDC buy and a sale of the stock worth 10 USDC at the oracle price (D-36).

### Morpho, data API

`https://blue-api.morpho.org/graphql`, chain 143. The market ID is in the field `marketId` or `id`. The field `uniqueKey` is not recognized. Used for comparison and history, not as the main source. The main source is the network.

### Aurora Intents (NEAR Intents), 1Click API

| Item | Value |
|---|---|
| Token list | `GET https://1click.chaindefuser.com/v0/tokens` |
| Quote and deposit address | `POST https://1click.chaindefuser.com/v0/quote` |
| Status | `GET https://1click.chaindefuser.com/v0/status?depositAddress=…` |

Verified: Monad is supported as both origin and destination; its token list includes MON, USDT0, and USDC on Monad.

Price-only quotes on 13 October 2026 (`dry: true`, no API key, no funds moved):

| Route | Result | Estimated time |
|---|---|---|
| 50 USDC on Base to USDC on Monad | 49.889 USDC arrives (cost about 0.22%) | 37 seconds |
| 50 USDC on Arbitrum to USDC on Monad | 49.889 USDC arrives | 27 seconds |
| 50 USDC on Ethereum to USDC on Monad | 49.894 USDC arrives | 47 seconds |
| 1 USDC on Base to MON on Monad | 39.45 MON arrives | 39 seconds |

The last row shows the gas top-up of Q-10 is possible as a second small transfer. The service rejects requests from some HTTP clients, so the backend must send a normal user agent.

Verified on 14 October 2026 (no funds moved): without a partner token every quote carries an app fee of 20 bps (0.2%) to a 1Click recipient, on top of the route cost; the 50 USDC rows above include it. A quote with `dry: false` returns a deposit address (EVM style for Base), `deadline` and `timeWhenInactive` about 72 hours after the deadline we asked for, `refundFee` and `withdrawFee`; its status is `PENDING_DEPOSIT` until funds arrive. Only `PENDING_DEPOSIT` has been seen so far. The backend also handles `INCOMPLETE_DEPOSIT`, `KNOWN_DEPOSIT_TX`, `PROCESSING`, `SUCCESS`, `REFUNDED` and `FAILED` from 1Click's documentation; not verified until a real transfer. One deposit address delivers one token, so the MON top-up is a second transfer (D-40).

Still not verified (BE-05): a real deposit; whether a partner token removes the 0.2% fee; the feature that runs automatic steps when funds arrive.

### Relay, quote API (BE-106, D-124)

Replaces Across (D-120): no Across key came after the form of 1 December 2026, so the Across code was removed. Read on 7 December 2026 from Relay's docs (`docs.relay.link`) and its live API.

| Item | Value | Status |
|---|---|---|
| Base URL | `https://api.relay.link`: `POST /quote/v3`, `GET /intents/status/v3?requestId=` | From Relay's docs |
| Key | `x-api-key` header. `/quote/v3` answers 401 without one; the status read works without. Self-serve: dashboard.relay.link, Apps, Create an App (no form, no wait) | 401 checked live. Key created by Dharu and set on the VPS on 8 December 2026 |
| Older quote | `POST /quote` answers without a key, but is deprecated since 25 November 2026, slower from 9 January 2027 and retired on 23 February 2027. The code does not use it | From Relay's docs; keyless answer checked live |
| Rate limits | 50 quotes a minute per app on the older `/quote`; `/quote/v3` not listed; more through the dashboard's support | From the docs, not measured |
| Chains | Lists Monad (143), Base (8453) and X Layer (196) as destinations and origins, and most large EVM chains | Read from `GET /chains` |
| Depository | `0x4cD00E387622C35bDDB9b4c962C136462338BC31` (`protocol.v2.depository`) on Ethereum, Optimism, BNB, Unichain, Polygon, Monad, X Layer, World Chain, Base, Arbitrum, Avalanche and Scroll, the 12 origin chains in `relayDepository` (`packages/shared`). Linea did not show this depository in the list read, so it is left out | Read from `GET /chains`. Not yet checked on each chain's explorer (SC-92) |
| Deposit calls | `depositErc20(address depositor, address token, uint256 amount, bytes32 id)` (selector `0xe8017952`) and `depositNative(address depositor, bytes32 id)` (`0x49290c1c`) on the depository | The selectors match live quotes |
| Approval | A token deposit starts with `approve(depository, amount)` for exactly the amount, on the token | Seen in a live quote (USDT on Arbitrum) |
| Live quotes | 0.01 ETH from Arbitrum: 14.49 USDC on Monad, Base and X Layer, about 1 to 2 s. 20 USDT from Arbitrum into Monad: 19.965 out, at least 19.566. All six quotes (USDT and ETH into each Levra chain) passed `planDeposit` unchanged | Older `/quote`, read on 7 December 2026 |
| Fees | $0.02 plus the fill gas; no platform fee for a plain bridge, 0.06% for a major swap, 0.15% for a minor one; taken out of the amount received | From the docs |
| Refunds | A failed fill is refunded on the origin chain to `refundTo` (the depositor), less gas; if the gas is more than the amount, nothing comes back | From the docs |
| Statuses | `waiting`, `depositing`, `pending`, `submitted`, `success`, `failure`, `refund`. Final: `success` and `refund`; `failure` retries or refunds | From the docs |

Other Relay contracts on the same chains (not used by the plan, which allows only the depository): `approvalProxy` `0x5567954cd026cebfe486062cb75848e0f1c12e58` and `erc20Router` `0x0729e2a4716d9f7dd17858d5d504426d228697f7` (v3.2), `relayReceiver` `0xa5f565650890fba1824ee0f21ebbbf660a179934` (Monad `0xf17902d51fdff7bf50aacc78d6bb399baf88b479`, none on X Layer). Read from `GET /chains`.

## Numbers measured on 13 October 2026

A starting point only. The backend measures again on a regular basis.

### First real run on mainnet

Measured on 13 October 2026 in the pre-market session, with the deployer wallet and tiny positions (SC-15). Verified from the receipts. One sample per market, so these are not averages.

| Market | Position | Margin in | Returned after a full close | Cost of the round trip |
|---|---|---|---|---|
| QQQ long | 3 USDC of stock | 1.500000 | 1.443299 | 0.0567 USDC, 1.89% of the position |
| HOOD long | 3 USDC of stock | 1.500000 | 1.443299 | 0.0567 USDC, 1.89% of the position |
| BIL long | 3 USDC of stock | 1.500000 | 1.479045 | 0.0210 USDC, 0.70% of the position |
| QQQ short | 0.00135 aQQQ, about 1 USDC | 1.500000 | 1.430726 plus 0.000069 aQQQ | About 0.018 USDC after counting the leftover stock |
| HOOD short | 0.00921 aHOOD, about 1 USDC | 1.500000 | 1.430223 plus 0.000421 aHOOD | About 0.024 USDC after counting the leftover stock |

The cost includes our 0.10% fee, which went to the fee recipient, the same wallet in this run. A short of 1 USDC at the oracle price sold for 0.97 on QQQ and 1.06 on HOOD, so aHOOD traded above its oracle price at that moment.

| Gas | Value |
|---|---|
| Open, charged | 1.64 to 1.78 million gas, 0.17 to 0.19 MON at 102 gwei |
| Close, charged | 1.49 to 1.60 million gas, 0.15 to 0.16 MON at 102 gwei |
| Whole run, 30 transactions | 2.20 MON |

Monad charges the gas limit, and the scripts send the estimate plus 50%, so the charged amount is 1.5 times the estimate. On a fork, a close sent with the bare estimate ran out of gas.

### Market depth (aggregator quotes)

Measured by the depth keeper (BE-04) on 13 October 2026 at 12:29 UTC, all sizes in one run. Method: every size is one KyberSwap route quote; a sale of $X sells the stock worth $X at the oracle price; the price impact is the execution price against the DEX mid price (D-36), positive when worse for the trader. The keeper repeats the full table once a day and the mid price every 10 minutes; `pnpm --filter @levra/keeper report:depth` prints the latest run.

| Stock | Exchange | Buy $100 | Sell $100 | Buy $300 | Sell $300 | Buy $1,000 | Sell $1,000 | Buy $3,000 | Sell $3,000 | Buy $10,000 | Sell $10,000 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| aQQQ | Uniswap v4 | +1.3% | +1.2% | +1.9% | +1.9% | +4.4% | +4.2% | +11.4% | +10.1% | +36.0% | +26.1% |
| aHOOD | Uniswap v4 | +1.3% | +1.3% | +2.0% | +2.0% | +4.6% | +4.6% | +12.0% | +11.3% | +38.0% | +28.8% |
| aBIL | Monday Trade | +0.3% | +0.3% | +0.3% | +0.3% | +0.4% | +0.4% | +5.4% | +99.9% | +251.6% | +100.0% |

About 1% of every small trade on aQQQ and aHOOD is the 0.90% pool fee. The aBIL pool cannot absorb a sale of $3,000 or more: the route returns almost nothing.

The earlier one-time check of 28 Anchored stocks found 24 with no route at all. That was not measured again.

### DEX price compared to oracle price

Same run. DEX mid as in D-36.

| Stock | Oracle | DEX mid | Deviation |
|---|---|---|---|
| aBIL | $91.52 | $91.62 | +0.1% |
| aQQQ | $740.64 | $726.08 | -2.0% |
| aHOOD | $108.83 | $116.26 | +6.8% |

### Usage

| Item | Number |
|---|---|
| Anchored stock lending market on Morpho Monad | None yet |
| aNVDA in circulation | About 60 shares, roughly $13,600 |
| aNVDA transfers in 14 days | 41 times, 8.84 shares, between 16 addresses |

## About Anchored

| Item | Details |
|---|---|
| Number of tokens | About 80 stocks on Monad since 16 April 2026 |
| Target | Professional and qualified investors outside the prohibited jurisdictions listed below |
| Identity check | For those who buy or swap directly with Anchored |
| Trading hours | 24 hours, 5 days a week |
| Dividends | Paid in USDC to the holder's wallet |
| Fees | 10 basis points when buying directly, 21 basis points when withdrawing |
| Control | Can block addresses (denylist) |
| Partner route | Needs a partner API key |

Unclear and must be asked of Anchored (X-12): what happens to dividends for stock held by Morpho, how stock splits are applied to the token and to the oracle price, and whether their terms of use allow the tokens to be used in a lending venue. The questions are drafted in `docs/outreach/anchored-questions.md`.

### Token behavior

Read from chain on 13 October 2026 (verified unless marked).

| Item | aQQQ, aHOOD, aBIL | USDC |
|---|---|---|
| Upgradeable | Yes. Each token is a beacon proxy. Beacon `0xfe296a422b74cb22bb3c507311f0663fd0d95dd8`, implementation `0x45ad0F7eb547B041cdf97e201566E194f36070f5`, beacon owner `0x0cB7D20d05eB07B6Aeed6654da58806a53672Db7` (beacon read for aQQQ only) | Yes. Proxy with implementation `0xbd520ea8cbb4f81b62aff3c3ffe7affd69800b6d` and admin `0xc66bf3ef02d30e942bbab7f871d07b14d0ccc619` |
| `permit` | No. `DOMAIN_SEPARATOR()` and `nonces()` do not exist | Yes. `DOMAIN_SEPARATOR()` and `nonces()` answer, `version()` is 2 (answers Q-18) |
| Pause | No pause function on the token itself | Yes, a pauser role exists. Not paused when read |
| Blocking | The token points to a compliance contract, `0xF1aeD4E4816a91CebfCBd33378E38962abf73276`, which is itself upgradeable. It has a denylist (`addToDenylist`, `removeFromDenylist`, `isDenylisted`) and an approved list (`isApproved`) | Circle blacklist. Morpho was not blacklisted when read |
| Roles | Minter and burner roles. No function that moves or burns another holder's balance was found in the current implementation | Circle roles |
| Supply | aQQQ total supply was 16.53 tokens | - |

Compliance contract checks on 13 October 2026:

| Address | `isDenylisted` | `isApproved` | `requireNotBlocked` | `requireCompliant` |
|---|---|---|---|---|
| Morpho | false | false | passes | reverts with `UserNotApproved` |
| KyberSwap router | false | false | passes | reverts with `UserNotApproved` |
| A random address | false | false | passes | reverts with `UserNotApproved` |

Reading: there are two levels. "Not blocked" is true for everyone who is not on the denylist. "Compliant" is true only for approved addresses, which fits identity-checked accounts. Since exchange pools and ordinary wallets hold and trade the tokens, plain transfers most likely need only "not blocked". On a local fork on 13 October 2026, aQQQ bought from the exchange was supplied to Morpho as collateral and withdrawn again, so a plain transfer to and from Morpho is allowed today.

What this means for us:

- Anchored can block the Morpho address or our router with one call, and can change token and compliance logic by upgrading. Collateral could then be stuck. This is threat T-08 and cannot be closed with code.
- Stock tokens have no `permit`, so lending stock in Earn needs a normal `approve` transaction first. The one-confirmation path with signatures (D-20) works for USDC only.

### Who may hold Anchored tokens

From Anchored's eligibility page (read on 13 October 2026). The products are for professional and qualified investors. Residents, citizens and entities of these places may not subscribe, buy or redeem: Afghanistan, Algeria, Belarus, Canada, China (not Hong Kong), Cuba, North Korea, Eritrea, Iran, Libya, Myanmar, Morocco, Nepal, Russia, Somalia, South Sudan, Sudan, Syria, the sanctioned regions of Ukraine, the United States, and Venezuela. US persons under Regulation S are excluded wherever they are. Sanctioned persons are excluded everywhere.

Our geo-blocking list is an open decision (Q-24). Earlier docs said "outside the United States and China". The real list is longer.

## Other services checked

| Service | Finding | Status |
|---|---|---|
| Envio | Its supported networks page lists Monad mainnet, chain 143, with HyperSync at `https://143.hypersync.xyz`. Whether an API token is required was not found | From documentation. Not run (BE-06) |
| Privy | App `cmwqzdxwq016t0hidh4mbfyl8` in the team account (levrafinance), created on 22 November 2026 after the old app on a personal account could not be found. Allowed origins: `https://app.levra.finance`, `https://levra.finance`, `http://localhost:3000`. Login methods: external wallets, email, passkey. Still in development mode. Embedded wallets made under the old app do not carry over. The embedded wallet is a normal key wallet by default (an HD wallet). It supports `signTypedData` and private key export. Smart wallets are an optional layer on top | From documentation. Run on 13 October 2026: embedded wallet creation by email and passkey, and export of its recovery phrase. `signTypedData` not run (FE-02, FE-11) |
| Railway | Hosted the backend from 14 October to 20 November 2026 (D-41, replaced by D-94): project `levra` with services `api`, `indexer`, `keeper` and `Postgres`, built from `main`. The old API address `https://api-production-c154.up.railway.app` no longer serves the API | Verified on 14 October 2026 that all three services ran. Checked on 20 November 2026: `/v1/health` answers 404 |
| VPS | Planned host of the backend (D-94): Docker Compose with Postgres, one API, one indexer and one keeper per chain, and Caddy for HTTPS. Setup in `docs/hosting.md` | Server running at netcup since 20 November 2026: VPS 1000 G12.5, 4 vCore, 8 GB RAM, 128 GB disk, Nürnberg (Germany), monthly. IP addresses kept out of this public repo. Backend not deployed yet. BE-90 |
| Telegram | Alert bot `@levra_alerts_bot` (BE-33, BE-50). Its token was only on Railway's keeper service (`TELEGRAM_BOT_TOKEN`) until 20 November 2026 and becomes a secret file of the keeper on the VPS (BE-90); the username goes on the api (`TELEGRAM_BOT_USERNAME`). Team alerts go to the "Levra Team" group (`TEAM_TELEGRAM_CHAT_ID`). It is a basic group: if it is ever upgraded to a supergroup, its chat id changes and the variable must be updated | Verified on 14 October 2026: `getMe` answers for the token, a test message reached the group, and the keeper runs `alerts` and `monitor` |
| Vercel | Hosts `apps/web` from Wangsit's account (root directory `apps/web`, Node.js 24.x), at `https://app.levra.finance` (production domain since 20 November 2026; Cloudflare CNAME `app` to Vercel, DNS only, not proxied, as Vercel asks). Since 2 December 2026 the same project also serves `levra.finance` (production, the landing through `apps/web/proxy.ts`) and `www.levra.finance` (308 to `levra.finance`). `levrafinance.vercel.app`, which redirected to the app, is no longer in the project's domains on 2 December 2026 and answers 404. The old `levra-mon.vercel.app` domain was removed on 20 November 2026 and answers 404. An import from a Hobby account that does not own the private repo fails at "Preparing Git Repository". Each origin the app runs on must be listed in the Privy allowed domains, exactly with its scheme | Verified on 13 October 2026: the site serves `/markets`, sign-in works, and each PR gets a preview deployment (FE-01) |
| Vercel Web Analytics | Counts page views without cookies. The app also sends five funnel steps with no amounts or addresses (`apps/web/lib/metrics.ts`): `sign_in_opened`, `confirm_opened`, `position_opened`, `deposit_address_shown`, `supply_confirmed`. Custom events need a paid Vercel plan; on Hobby only page views are kept | From documentation. Not checked on the dashboard (FE-54) |
| Local fork | Anvil 1.8.3 forks Monad through the public RPC. Reads and an impersonated `approve` work | Verified for those calls only (SC-02) |

## Monad: Chainlink xStocks feeds (D-121)

Read onchain on 2 December 2026 around 07:50 UTC through `rpc2.monad.xyz`, for the move from Anchored (D-121, SC-90).

| Item | Finding | Status |
|---|---|---|
| Feed directory | Chainlink's directory for Monad (`reference-data-directory.vercel.app/feeds-monad-mainnet.json`, the data behind docs.chain.link) lists 113 feeds, 6 of them `TokenizedEquities`: wQQQx, wNVDAx, wSPYx, wTSLAx, wSPCXx and wEWYx, each "(Calculated)", heartbeat 3,600 s, deviation 0.05%, market hours `us_equities_24/5`. No feed for HOOD, BIL or GOOGL | Verified |
| wQQQx / USD | `0x7CA45B17D8D43059a222dEC5d991B613F61c02d9`, answer 664.72 USD, written 17 minutes before the read | Verified onchain |
| wNVDAx / USD | `0x03ffa4673c060339E6a8E5Ba1a12B3301c966bf0`, answer 153.67 USD, 5 minutes old | Verified onchain |
| wSPYx / USD | `0x2e2dA5717eDE960F8b77Af4cFcBDC4Ca3099006D`, answer 741.31 USD, 40 minutes old | Verified onchain |
| wTSLAx / USD | `0xE42022cCe1913626AE4297B99291d3Ba24Cc9281`, answer 418.37 USD, 16 minutes old | Verified onchain |
| wSPCXx / USD, wEWYx / USD | `0x7577154038de77668d0188baF47707EDcd86d0b3`, `0x54D1645F9C1338f63407Fa64156eCeD9e195AB25` | In the directory, not read |
| Feed contract | 8 decimals, aggregator `DualAggregator 1.0.0` (wQQQx: `0xd2AA78Fa96E7B49e1D678151818204B638fb1293`), `minAnswer = 1`, `maxAnswer` near the int192 maximum, so our adapter needs its own bounds (D-69, D-89) | Verified onchain for wQQQx |
| Feed owner | All six proxies are owned by `0x73877Fe34aA2b162430CeF680FEA268B8Ec1c4F1`, a Safe 1.3.0, 4 of 9 (a different address from the X Layer owner, the same shape) | Verified onchain |
| Weekends and holidays | The same rule as on X Layer. Every round of wQQQx, wNVDAx, wSPYx and wTSLAx from 25 November 00:00 UTC, read on 4 December 2026 around 10:45 UTC (BE-103): 2,724, 6,322, 1,527 and 3,760 rounds, no gap of 2 hours or more except two. Thanksgiving: last writes 26 November 00:48 to 00:59 UTC, first writes 27 November 01:00 UTC, so a stop at Wednesday 20:00 ET and a reopen at Thursday 20:00 ET, the evening before the next trading day (gaps of 24.0 to 24.2 hours). Early close on Friday 27 November: last writes 21:40 to 21:59 UTC, so a stop at 17:00 ET, 4 hours after the 13:00 ET close; first writes 30 November 01:00 UTC, Sunday 20:00 ET (gaps of 51.0 to 51.3 hours). Our calendar's feed schedule closes at the exchange close on such days, before the stop, the safe side | Verified onchain on 4 December 2026, from round history |
| Wrapped tokens | wQQQx `0x4C1AE29c159838fC1b224636E28E086EB69101f7` (supply 1,428), wNVDAx `0xa8ddb5Cd96b5222AFe198316E9A57CAA642850D5` (5,243), wSPYx `0xE7E553Cd128F0011777323A0b44a7b96EA1CB540` (1,311), wGOOGLx `0xf8c5308F80E459bb53d9EbE689854d9cBb2Caa6f` (0): the same addresses as on X Layer. Underlying: QQQx `0xa753A7395cAe905Cd615Da0B82A53E0560f250af`, NVDAx `0xc845b2894dBddd03858fd2D643B4eF725fE0849d`, SPYx `0x90A2a4c76b5D8c0bc892A69EA28Aa775a8f2dD48`. wTSLAx `0xc3FdBe3A68EE5dE461D30415a8165cf9Aefe1171` (supply 2,356), underlying TSLAx `0x8aD3c73F833d3F9A523aB01476625F269aEB7Cf0`, found in KyberSwap's token list and checked onchain on 2 December 2026 (symbol, `asset()`, the same implementation, pauser, owner and sanctions list as wQQQx) | Verified onchain |
| Our markets (SC-90) | Enabled by the timelock on 4 December 2026 (tx `0x7f704c2a...`, block 127830224): QQQ, NVDA, SPY and TSLA, long and short. The 5 Anchored markets refuse opening and still close. All 8 new markets held no supply right after | Verified onchain on 4 December 2026 |
| Token controls | wQQQx: implementation `0x76c6851e...5583`, `pauser()` `0x8768cDA7A463DAe1baA6b2500EFB025ebd7FFC50`, `isPaused()` false, owner `0x49754062E35f7591B93cc4F9915965be89643a65`, 1 wQQQx = 1.00346 QQQx; QQQx: implementation `0x65c40d62...f19b`, the same pauser, `sanctionsList()` `0x615Dd3B9445A94334C1579F68115042D77CC7c44`. All the same as on X Layer ("Wrapped xStocks" below). The pauser and the owner changed later the same day, next row | Verified onchain for wQQQx and QQQx around 08:00 UTC on 2 December 2026 |
| Control change on 2 December 2026 | The pauser of every xStock we use on Monad went from the Safe `0x8768...FC50` (2 signatures) to `0x2288195350F428B51e2F5200934c1aeBEe76DaA0` at block 127269651 (10:36:35 UTC), in a batch sent through the Safe `0x4975...3a65` (tx `0x6a6b26822947dab4d8512e300bf1042b6ca53e56ce790820fe978f5d51f41fe5`). The owner went from that Safe (2 of 3) to `0x259914741A047d5272089b62E80Def02deA9E27B` (QQQx at block 127272547, 10:51:08 UTC; the four wrappers read the same). The owner of both proxy admins, which can upgrade the tokens, is now `0x5202712F09F7D9265a38d1Cf02DB974Fe95Ab62F` (wrapper admin at block 127282791, 11:42:39 UTC). The three new addresses have no code and nonce 0 on Monad. Nothing is paused, the implementations and the supplies of QQQx, NVDAx, SPYx and TSLAx did not change, and the sanctions list still belongs to the old Safe | Verified onchain. Not verified: why, who holds the new keys, and how many signatures they need. No announcement found |
| Sanctions list | QQQx, NVDAx, SPYx and TSLAx all read `0x615Dd3B9445A94334C1579F68115042D77CC7c44`. Morpho, both routers, the liquidator and KyberSwap are not listed | Verified onchain on 2 December 2026 |
| xStocks factories | `XStocksFactory` `0x9768d3956a850913fb74594ebf40dff9b5b576f3`, `WrappedXStocksFactory` `0x28b40fc9dde267a91ed739961042ca34d5a1db2a` (from the Monad protocols registry, PR #515), both have code | Code verified onchain |
| Swap depth | KyberSwap routes USDC to wQQQx, wNVDAx and wSPYx through Uniswap v4, Kuru, Hanji and the ERC-4626 wrapper. $1,000 and $10,000 buys came within 3 to 46 bps of the feed (wQQQx +3 bps at $1,000) | Measured once, 2 December 2026 |
| Morpho markets | No Morpho market on Monad has a wrapped xStock as collateral (Morpho API, 152 markets on chain 143). Ours will be the first | Read from the Morpho API |
| Owner path | `RiskManager` and `MarginRouter` on Monad are owned by the timelock `0xf1F6...14Dd`, `getMinDelay()` 172,800 s (48 hours). The USDC vault is owned by the team Safe with a 86,400 s (24 hour) timelock. The router's swap targets are fixed at deployment and KyberSwap is one, so the router stays | Verified onchain |
| Stock holder for tests | `0x188d586ddcf52439676ca21a244753fa19f9ea8e` (a contract) holds most of each wrapped xStock on Monad (wQQQx 1,369 of 1,394, wNVDAx 5,181, wSPYx 1,290, wTSLAx 2,283). The fork test takes the short markets' stock from it. Morpho holds none | Read onchain on 3 December 2026 |
| Quotes through our router (BE-103) | `apps/api/test/monad-chainlink-quotes.fork.test.ts` on an anvil fork of Monad mainnet, with the SC-90 timelock calls played as the timelock: the 8 Chainlink markets enabled, the 5 Anchored ones refused. A $100 margin long (1.5x) and short (0.7x) of QQQ, NVDA, SPY and TSLA each opened and closed in full at the API's quoted calldata through KyberSwap, the router ending with no USDC and no stock. Open within 11 bps of the preview, close within 26 bps (NVDA long close -26, all others 3 bps or less); open gas 0.65 to 1.14 million, close 0.54 to 1.10 million. Each stock ran on a fresh fork: a KyberSwap buy through Kuru's order book reverts once the fork is a few minutes behind, while the same calldata passes on the live node (checked with `eth_call` and state overrides) | Fork test, 3 December 2026, blocks 127616206 to 127617405 |

## Base (chain 8453)

Read from the Base RPC (`https://mainnet.base.org`, block 59495063), the Morpho API, Sourcify, Morpho Docs and Base Docs on 19 November 2026, around 11:00 to 12:00 UTC (SC-70). Every address below has code on Base mainnet at that block. "Verified onchain" means a call to the contract returned the stated value. The transfer policy per token is SC-71 and is not covered here.

### Infrastructure

| Contract | Address | Status |
|---|---|---|
| Morpho (Blue core) | `0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb` | Verified onchain. Same address as on Ethereum |
| AdaptiveCurveIrm | `0x46415998764C29aB2a25CbeA6254146D50D22687` | Verified onchain: `MORPHO()` is the core above. Every stock market below uses it |
| MorphoChainlinkOracleV2 factory | `0x2DC205F24BCb6B311E5cdf0745B0741648Aebd3d` | Code present. Address from Morpho Docs |
| MetaMorpho factory v1.1 | `0xFf62A7c278C62eD665133147129245053Bbf5918` | Verified onchain: `MORPHO()` is the core above. Address from Morpho Docs. The one to use for Levra vaults (as D-24 on Monad) |
| MetaMorpho factory v1.0 (old) | `0xA9c3D3a366466Fa809d1Ae982Fb2c46E5fC41101` | Verified onchain: `MORPHO()` is the core above. Do not use |
| Vault V2 factory | `0x4501125508079A99ebBebCE205DeC9593C2b5857` | Code present. Address from a summary of Morpho Docs, not read verbatim |
| PublicAllocator (for MetaMorpho vaults) | `0xA090dD1a701408Df1d4d0B85b716c87565f90467` | Verified onchain: `MORPHO()` is the core above, Sourcify name `PublicAllocator` |
| BluePublicAllocator (for Vault V2) | `0xAED282B8aD9257BB1272e93aE63A32A53621e412` | Sourcify name `BluePublicAllocator`, reads `vaultV2Factory()`. Not for MetaMorpho vaults |
| MorphoRegistry | `0x5C2531Cbd2cf112Cf687da3Cd536708aDd7DB10a` | Code present. Address from Morpho Docs |
| USDC (native, Circle) | `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` | Verified onchain: `symbol()` is "USDC". Every stock market below lends it |
| Permit2 | `0x000000000022D473030F116dDEE9F6B43aC78BA3` | Code present (canonical address) |
| Multicall3 | `0xcA11bde05977b3631167028862bE2a173976CA11` | Code present (canonical address) |
| Safe 1.4.1 singleton | `0x41675C099F32341bf84BFc5382aF534df5C7461a` | Verified onchain: `VERSION()` is "1.4.1" |
| Safe 1.4.1 L2 singleton | `0x29fcB43b46531BcA003ddC8FCB67FFE91900C762` | Code present (canonical address) |
| Safe 1.4.1 proxy factory | `0x4e1DCf7AD4e460CfD30791CCC4F9c8a4f820ec67` | Code present (canonical address) |
| Coinbase oracle registry | `0x3f3E8cf41cdd3b1D118c16471aB0113DfDDd5CaD` | Sourcify name `OracleRegistry`. `getOracleParams(address token)` returns `(uint256 multiplier, bool paused)`, keyed by the stock token, not by the feed. Pausing is `setOraclePaused` behind `PAUSER_ROLE`. Verified onchain for the 8 tokens below. Address from Base Docs |
| B20 policy registry | `0x8453000000000000000000000000000000000002` | Precompile (code size 1 byte). Address from `api.coinbase.com/v1/tokenized-stocks/chains`. `policyExists` and `isAuthorized` are read in SC-71 |
| Stock token factory (`B20AssetFactory`) | `0x4bA3E29E254F25E94E61C4c9d67b37027331534D` | Verified onchain: ERC-1967 proxy to `0xbbcb88b1e706624d7fb631b0b2557a173ef028ca` (Sourcify name `B20AssetFactory`), deployed at block 48459816. `transferPolicyId()` is 5, `SECURITY_TOKEN_DECIMALS()` is 8, `tokenSupplyManager()` is the manager below. Each new token emits `SecurityTokenDeployed` |
| Token supply manager | `0xD1Ca4dAcdf3231011D175351f1f02D15C7c5664C` | Verified onchain: ERC-1967 proxy to `0x3f27d252526470a04d6222252e37b84580a4c6e3` (Sourcify name `TokenSupplyManager`) |
| 1inch AggregationRouterV6 | `0x111111125421cA6dc452d289314280a0f8842A65` | Sourcify name `AggregationRouterV6`. Same address as on other chains. Swap target on Base (D-72) |
| KyberSwap MetaAggregationRouterV2 | `0x6131B5fae19EA4f9D964eAc0408E4408b66337b5` | Sourcify name `MetaAggregationRouterV2`, the same address as on Monad. Seen routing into the Aero NVDAc pool on 19 November 2026. Swap target on Base (D-80) |
| Aero Slipstream V3 CL factory | `0x9CB220581b91b0C83223012FE69688b92aD07a76` | Listed as `clFactory` in Dromos Labs' official deployment file (`github.com/Dromos-Labs/metadex-slipstream-public`, `deployment-addresses/cl-base.json`; the org is linked from aero.xyz). Aero is the merger of Aerodrome and Velodrome, live since 21 October 2026 (press). Holds the deepest stock pools, see below |
| Aero SwapRouter | `0x9Ee35Bf1bd69a03c6F0393582030fCe8Bb93D418` | `swapRouter` in the same file. Verified onchain: `factory()` is the factory above, Sourcify name `SwapRouter`. Swap target on Base (D-80) |
| Aero MetaQuoter | `0x1dDfeC5058180C207F55BB77D95AcDd0d8227868` | `metaquoter` in the same file. Code present. Quotes one pool with `quoteExactInputSingleV3` (BE-96, see "Swap providers in the backend") |
| Aero Voter | `0x382409fad8503FbCdbB27A4211551fa03e884078` | `voter` in the same file; the factory's `voter()` returns it |
| Aerodrome (before the merger) | v2 PoolFactory `0x420DD381b31aEf6683db6B902084cB0FFECe40Da` and Router `0xcF77a3Ba9A5CA399B7c97c74d54e5b1Beb874E43`; Slipstream factories `0x5e7BB104d84c7CB9B682AaC2F3d509f5F406809A` (SwapRouter `0xBE6D8f0d05cC4be24d5167a3eF062215bE6D18a5`) and `0xf8f2eB4940CFE7d13603DDDD87f123820Fc061Ef` (SwapRouter `0x698Cb2b6dd822994581fEa6eA4Fc755d1363A92F`) | From the aerodrome-finance GitHub READMEs. Their stock pools are empty (v2: AAPLc, NVDAc and SPCXc pools hold under $30) or much smaller than Aero's. Not used |

The last three addresses come from `api.coinbase.com/v1/tokenized-stocks/chains`. Our network blocks that host, so it was read over another connection on 19 November 2026.

### Stock tokens and Morpho long markets

All stock tokens are B20 precompiles: the address starts with `0xb2000`, its code size is 1 byte, and `symbol()` and `decimals()` answer. All have 8 decimals. Each "listed" market below is shown by Morpho's own app and lends USDC with the AdaptiveCurveIrm. Supply and borrow in USD are from the Morpho API and change daily.

| Stock | Token | Market ID (listed) | LLTV | Morpho oracle | Supply / borrow (USD) |
|---|---|---|---|---|---|
| AAPLc | `0xb200000000000000000000C2e324d24d7eEcd1fb` | `0xae1a30486234bf7e7ac166c7c03d9bc5f2cd8a39be2c48e73c665ac7148c3c28` | 62.5% | `0xEcC5c9bf18CB2CfC94C2f7EFf8BDd5837A60AB0e` | 16,148 / 14,653 |
| AMZNc | `0xb200000000000000000000d9192b6B456483C2E8` | `0xcca091ada0a486dd74743ab5f1b1b972adefaad357e2634fd7362a0d798dcd42` | 62.5% | `0x52cE337EC871EC8f3490285b70A42aAb07814769` | 27 / 25 |
| GOOGLc | `0xb2000000000000000000002D0BA3164cc74f58B7` | `0xa3913d896b7e9c0e0a84f1be27d376cf2065616101cb7c44674af8a154e684cc` | 77% | `0x24DC11055aa5b2C5692E4B77d7285c4f0fd9Cf99` | 5,271 / 4,773 |
| GOOGLc | same | `0x0cc78b1f4993015116e90626a18a1ba0e1ca73d0b75781b231d02fa5536e62a5` | 62.5% | same | 0 / 0 |
| METAc | `0xb2000000000000000000008bC8786B856E61707C` | `0x44b343b5087c0bd34207cb5c199f12030777bf6b8c0a128438246f1212f37ca5` | 62.5% | `0x4752B27dFc1931eb9a5DFEFC7FBC9d0af9020dC7` | 11,915 / 10,959 |
| MSFTc | `0xB200000000000000000000Ab99cFa739E253872B` | `0x4f9329a87a70e722cdab07b3647ef705671b25079d4f3bae559be5cfe12a7318` | 62.5% | `0x5a4CEB3240d50A16a8BBBBc0F72C53018B8E38be` | 37 / 25 |
| NVDAc | `0xb20000000000000000000078ee7ce2fE4908108C` | `0xb4b42dd66cef25614b94510a910d54b2c148e7621d22b4271566724beda63d13` | 62.5% | `0x4F698C04d01d9CebCDd9494c189aBdD6C5453f84` | 1,593 / 1,455 |
| SPCXc | `0xb2000000000000000000007b9fcbd005511aCBd5` | `0xce983b9ee6344e16ebbcc66812f23caafc63ae83fcc14fa29b66c7e69e9cecf6` | 62.5% | `0x9079857a2b5FFfC3d87052b11b866a185B4A6483` | 6,255 / 5,671 |
| TSLAc | `0xb2000000000000000000001e800a7f5189430cD0` | `0xc819df1685193012fc1d189e4ae22f6658442805f121303aebb04c81bd6d55d5` | 62.5% | `0xFDD26bC94502a281f333e9593501d9A3C5a9905c` | 0 / 0 |

Morpho also has unlisted markets for these tokens (other oracles, LLTV up to 98%). They hold almost nothing and are ignored. The listed markets that hold real supply are about 90% borrowed, and the TSLAc market and the 62.5% GOOGLc market are empty, so a new long finds little USDC until a vault (ours or others) supplies more.

### Stock liquidity (BE-71)

Pools against USDC from GeckoTerminal on 19 November 2026 around 15:00 UTC, largest first. "Aero" is the Aero Slipstream V3 factory above; "Aerodrome 3" is the pre-merger factory `0xf8f2...`. Reserves and volume change daily.

| Stock | Largest pool (Aero) | Reserve | 24 h volume | Next pools |
|---|---|---|---|---|
| NVDAc | `0xf668e21993f0acd7ab00bb1cfbaed0df28a3c8ec`, dynamic fee (0.146% at the read) | $1.80M | $14.6M | Aerodrome 3 $368k, Uniswap v3 $92k, Uniswap v4 $53k |
| AMZNc | `0x532e0f46...` | $1.40M | $8.9M | Aerodrome 3 $47k, Uniswap v4 $29k |
| GOOGLc | `0x16c70f04...` | $1.36M | $8.3M | Aerodrome 3 $213k, Uniswap v3 $43k |
| METAc | `0xd072410f...` | $876k | $6.8M | Aerodrome 3 $103k, Uniswap v4 $27k |
| AAPLc | `0xf5fcb9cd...` | $340k | $3.5M | Aerodrome 3 $58k, Uniswap v4 $27k |
| MSFTc | `0x2740c0fa...` | $318k | $3.5M | Uniswap v4 $27k, Aerodrome 3 $16k |
| SPCXc, TSLAc | not read (rate limited) | | | |

Reserve is the whole pool, not the depth near the price.

### Swap cost through 1inch (BE-71)

1inch Swap API v6.0 (`api.1inch.dev`, chain 8453), 19 November 2026 around 15:30 UTC, a Thursday in US regular hours. The cost is the price paid against the Chainlink feed price, in basis points: positive means paying more than the oracle when buying, or getting less when selling. It mixes the gap between the DEX and the oracle with price impact.

| Stock | Buy $100 | Buy $1,000 | Buy $10,000 | Sell $1,000 | Main venues |
|---|---|---|---|---|---|
| AAPLc | 32 | 37 | 38 | 27 | Metric |
| AMZNc | -2 | -1 | 2 | 66 | Metric |
| GOOGLc | -8 | -7 | -6 | 71 | Metric |
| METAc | 57 | 58 | 58 | 8 | Metric |
| MSFTc | 52 | 53 | 70 | 37 | Aero CL |
| NVDAc | 42 | 50 | 48 | 20 | Metric, Baibai |
| SPCXc | 71 | 72 | 67 | -1 | Metric |
| TSLAc | 54 | 57 | 84 | 38 | Aerodrome Slipstream, Aero CL |

- 1inch routes all 8 stocks. A $10,000 trade costs about the same as $100 for six of them, so the depth is well above our first position sizes. MSFTc and TSLAc rise by 17 and 30 bps at $10,000.
- Built swaps (`/swap`, sender and receiver a contract, `disableEstimate`) for $1,000 of NVDAc, TSLAc and MSFTc target the 1inch router `0x1111...2A65`. Run with `eth_simulateV1` on the live node from Morpho's address (a contract holding USDC, standing for our router), each succeeds and delivers exactly the quoted amount, using 446,000 to 565,000 gas.
- The API refuses requests whose User-Agent looks like a script library (Cloudflare error 1010). Send a plain client name.
- Verified by quote and simulation on this date only. Prices and routes change by the minute.

### Levra deployment on Base (SC-76)

Deployed on 22 November 2026 by `make deploy-base` from the deployer `0x7C7b6639d9cb9Eb691de0Eb90146ff77cde947D0`: 73 transactions, all status 1, blocks 60554987 to 60555427, about 0.000142 ETH in total. The binding list is `contracts/deployments/base.json`, bundled as `@levra/shared/deployments/base`.

| Contract | Address |
|---|---|
| `MarginRouter` | `0xf5585feA7aeDC5e148201052f73139111810aA88` |
| `RiskManager` | `0x8354ff472d87C942f9186acc83e0600424272594` |
| `Liquidator` | `0x92Da4B8c28FE980aAd902b0824aef5D90d6BCBF7` |
| `Lens` | `0xa8d15000992Cd055E7731E884D91b16F2123A327` |

16 markets (long and short for 8 stocks), one `ChainlinkSessionOracle` each. Verified on chain on 22 November 2026: all four contracts have code; owner of router, risk manager and liquidator was the deployer until the handover below; router keeper `0xD30865fcA0C71B3aA3d617a8790C6aC0884B7645`, liquidator keeper `0x29202644892Ec09885fA97d1Bd428b3b01c8CEcA`, calendar poster `0xf8Fe4cBFc742aeBD5509c7d2275a9538ed9Ea905`, oracle age poster `0x2cF63398c3faFBdeCAaeEfE8E8a3C815dD300DAF` (Dharu's keys on the VPS). B20 recheck with these addresses (SC-71): all 8 stocks on policy 5, none paused, and router, liquidator, risk manager, lens and Safe authorized; `b20-policy.live.test.ts` 32 of 32. Source verified on Basescan (router, risk manager, liquidator, lens and the AAPL oracle exact match, the other 15 oracles similar match) and on Sourcify (20 exact). The free Etherscan API plan does not cover Base, so Basescan was done through its web form. Earn vault `Levra USDC` (`lvUSDC`) `0x58e732287C17922E9f071d09bC0D5bf5Dd7285b8`, MetaMorpho v1.1, deployed on 22 November 2026 (21 transactions, blocks 60565888 to 60566038). Read on chain: asset USDC, fee 10% to the team Safe, timelock 1 day, supply queue of the 8 long markets, caps AAPL, AMZN, GOOGL, META, MSFT 10,000 USDC each; NVDA and TSLA 5,000; SPCX 2,000 (initial proposals), owner the team Safe since 22 November 2026, no curator or guardian. Exact match on Sourcify.

Handover started on 22 November 2026 (SC-55, `script/HandOver.s.sol`, 6 transactions, all successful): `TimelockController` `0xA0089B68a8CFf4d810985DF8503815b3d1344c67` with a 2 day delay, proposer and executor the team Safe only, no outside admin; the Safe is guardian of the risk manager; pending owner of the risk manager, router and liquidator is the timelock, of the vault the Safe. Read on chain the same day: the deployer is still owner of all four until the Safe accepts. The Safe batches are `~/Desktop/levra-safe/base-handover-step1.json` (schedule and vault accept) and `step2` (execute after 2 days), not in the repo. Timelock operation id `0x1a4aa380e2f4e540cd80997b7b32ef952ce432763d19f957246b27b80b26af43`. Step 1 executed by the Safe on 22 November 2026 (signed by Wangsit, executed by Nabil): `0x7b59b025e93a6aa7a8f8de72e127ddf4348183a9d9d0904c25d5c73e001eb9f4`, block 60573480. Read on chain: the vault owner is the Safe; the timelock operation is pending and ready from 23 November 2026, 23:51:11 UTC. Step 2 executed by the Safe on 25 November 2026: `0x9f1f201b7457196bf7da41a932028ee67e8bb59492d5a3fd93d836ffdaf315db`, block 61985496. Read on chain the same day: owner of the risk manager, router and liquidator is the timelock, no pending owner; the Safe is proposer and executor, the timelock is its own admin, the deployer holds no role.

### Full long and short on Base, simulated (SC-75)

`make base-live-e2e` on 19 November 2026 at block 59581480 (NVDA oracle $152.98): our router, risk manager and two `ChainlinkSessionOracle` were deployed inside an `eth_simulateV1` run on the live node, with an NVDAc long and short market and lent liquidity. A user with 1,000 USDC then:

| Step | Route | Result | Gas |
|---|---|---|---|
| Open long, $100 margin and $100 borrowed | 1inch | 1.30121303 NVDAc collateral | 813,071 |
| Open short, $50 of NVDAc | KyberSwap | 0.3268353 NVDAc debt | 894,490 |
| Close long in full | Aero SwapRouter | Debt and collateral 0 | 619,089 |
| Close short in full | 1inch | Debt and collateral 0 | 716,225 |

The router ended with 0 USDC and 0 NVDAc. The user ended with 997.18 USDC and 0.00856 NVDAc (the buy back surplus), so both round trips cost about $1.50 in fees, spread and interest. Verified by simulation only; nothing was sent.

On Monad (chain 143), 1inch quotes aQQQ and aHOOD through the same Uniswap v4 pools KyberSwap uses, and returns `INSUFFICIENT_LIQUIDITY` for aBIL. So Monad keeps KyberSwap (D-81).

### Swap providers in the backend (BE-96)

`packages/swap` holds the three Base providers behind one interface (D-104):

- KyberSwap: `aggregator-api.kyberswap.com/base/api/v1`, the same `/routes` and `/route/build` calls as on Monad.
- 1inch: Swap API v6.0 `/quote` for prices and `/swap` for calldata, with the bearer key, a plain User-Agent, `disableEstimate=true` and the slippage in percent. One request per 1.1 s by default (initial proposal, our plan's limit is not yet confirmed).
- Aero: the factory's `getPool(tokenA, tokenB, tickSpacing)` for each enabled tick spacing (1, 10, 50, 100, 150, 200, 250, from the factory's constructor), then the MetaQuoter's `quoteExactInputSingleV3(pool, tokenIn, amountIn, sqrtPriceLimitX96)` per pool through `eth_call` (it simulates the swap and reverts with the result; source `contracts/periphery/lens/Metaquoter.sol` in the Dromos Labs repo). The pool that gives the most is used in `exactInputSingle` on the SwapRouter.

Live check earlier on 22 November 2026 (a Sunday, so the stock markets were closed): 100 USDC into each of the 8 stocks, sender a fixed address. KyberSwap and Aero both answered for all 8, within 0.05% of each other (for example NVDAc 0.76767 and 0.76755). 1inch was not called, its key is on the VPS only. Verified: quotes and calldata build. Not verified yet: that the built calldata delivers the quote (`eth_simulateV1`, part of BE-96's "Done when").

Simulation on 22 November 2026 around 16:35 UTC, also with the stock markets closed (`packages/swap/test/base-live.test.ts`, run with `BASE_LIVE=1`): for each of the 8 stocks, a 100 USDC buy and a sell of 95% of the quoted stock, built with our Base router `0xf5585feA7aeDC5e148201052f73139111810aA88` as sender and recipient and run inside `eth_simulateV1` on the public Base node (the router's code is cleared in the simulation so it can send plain calls; its address, and so the B20 transfer policies, stay the same). Verified for KyberSwap and Aero, 16 of 16: every buy and sell succeeds and delivers at least the quote less 1%. Aero delivered exactly its quote. KyberSwap delivered the quote within 1 base unit except MSFTc (4 bps under) and NVDAc (6 bps under), where the price moved between quote and simulation. Gas per swap: Aero 268,000 to 412,000; KyberSwap 363,000 to 1,582,000 (NVDAc buy, a split route). 1inch not run: its key is not on this machine. Run it with `ONEINCH_API_KEY` set to close that gap.

Quotes through the API on 23 November 2026, a Sunday around 18:00 UTC (`apps/api/test/base-quotes.live.test.ts`, BE-72, run with `BASE_LIVE=1`): the API answers on a virtual Base, where each of its reads and gas estimates runs in `eth_simulateV1` on the public node after setup calls (lent liquidity in the market, 300 USDC for the user, the approval and the router's Morpho authorization). Every simulation of a case is pinned to one block: on `latest` the public node answers from different blocks, and a KyberSwap route then failed now and then ("Call failed"). SPCX, since on a weekend the other stocks' DEX price sits more than their 2% limit from Friday's feed price. Verified, 7 runs in a row after the pinning (the last 3 with the Earn case): a 1.5x long and a 0.7x short of 100 USDC open and close through the quoted transaction with the quoted gas limit; collateral and returned USDC match the preview within 1 bp (limit: the 1% slippage); the position ends empty and the router holds no USDC or stock; gas used is 62% to 77% of the quoted limit in the logged runs. Earn: a user's 2 SPCXc supplied to the short market and 100 USDC deposited in the vault show in `/v1/8453/earn/:address` with the exact amounts. 1inch not included (no key on this machine). Not run: the other 7 stocks, with the markets open (`BASE_LIVE_STOCK`).

Both runs again on 23 November 2026 around 03:15 UTC, a Monday with the Base session `REGULAR`, on the VPS with the 1inch key (deployed commit `3bed431`):
- Swap calldata (`base-live.test.ts`), 100 USDC per stock. 1inch: 8 of 8, each buy and sell delivers its quote exactly or within 1 bp (META sell and NVDA buy 1 bp under), gas 308,000 to 485,000 per swap. Aero: 8 of 8, exactly its quote, gas 268,000 to 414,000. KyberSwap: AAPL, AMZN, SPCX and TSLA passed (0 bps); GOOGL, META, MSFT and NVDA failed one after the other, and the error was not captured. The same 8 then passed from another machine minutes later, within 2 bps except an AAPL sell 68 bps under its quote (still inside the 1% slippage; the price moved). Most likely KyberSwap's rate limit on a burst of requests (not verified).
- API quotes (`base-quotes.live.test.ts`) for all 8 stocks, 1inch competing. The 1.5x long opens and closes for all 8, within 8 bps of the preview. The short and the Earn case passed for AAPL, GOOGL, NVDA and SPCX. For AMZN, META, MSFT and TSLA they failed in the test's own setup, not in the API: the setup took the lent stock from Morpho, which holds less than the 5 shares needed (TSLAc 0.001, MSFTc 0.14, AMZNc 0.76, METAc 1.45), while their Aero pools hold 280 to 3,000. The setup now takes it from the largest holder among Morpho and the stock's Aero pools; rerun from another machine (without 1inch), the four pass 3 of 3: short open and close within 1 bp, long close within 4 bps, Earn exact. Gas used is 55% to 80% of the quoted limit.

Final run on 25 November 2026 around 13:00 UTC, a Wednesday before the US open, against the finished Base deployment (`contracts/deployments/base.json`, owned by the Safe and timelock since SC-55), from a laptop without the 1inch key (KyberSwap and Aero competing): all 8 stocks pass 3 of 3. Long open and close, short open and close: within 6 bps of the preview (GOOGL long close 6 bps under, META long open and NVDA short open 1 bp under, every other 0). Earn exact. One earlier GOOGL long failed 3 times in a row within about 10 minutes: the API answered 502 "Could not simulate the transaction." because `openLong` reverted without data. KyberSwap alone and Aero alone each passed in the same minutes, and 5 later runs with both passed. Which provider's route won and failed was not logged (not verified; KyberSwap is the likely one, as its calldata also failed for some stocks on 23 November). BE-102 makes the API fall back to the next provider and log the failing one.

### Base Builder Codes (BE-74)

From Base's docs (docs.base.org, "Builder Codes"), read on 23 November 2026: an app registers a project on the Base Dashboard (dashboard.base.org, Settings, Project Settings, Builder Code; codes look like `bc_` and 8 characters) and appends it to a transaction's calldata as an ERC-8021 suffix; Base reads it from the end: the 16 byte marker `0x8021…8021`, a 1 byte schema id, a 1 byte length, then the codes in ASCII. No contract change is needed. Base's overview page shows an example hex with the length before the codes; `ox/erc8021`, which Base's own guides use, writes the length after them, and so do we (tested against `ox`). Verified by simulation on 23 November 2026: Base long and short quotes, open and close, run through our router with a test code appended. Not verified yet: that the Base Dashboard counts our transactions (needs a real transaction). Levra's code: `bc_1w63m4n4`, from the Levra project on the Base Dashboard, set in `builderCodes[8453]` on 23 November 2026.

### Transfer policy and pause (SC-71)

Read and simulated against the live Base node on 19 November 2026 at 13:20 UTC (block 59520298). The check is `packages/shared/b20-policy.live.test.ts`; run it with `BASE_RPC_URL` set.

| Item | Finding | Status |
|---|---|---|
| Policy per scope | All 8 tokens use policy 5 for `TRANSFER_SENDER_POLICY`, `TRANSFER_RECEIVER_POLICY` and `TRANSFER_EXECUTOR_POLICY` (read with `policyId(bytes32)` on the token). It is also the default the stock token factory gives new tokens (`transferPolicyId()` is 5) | Verified onchain |
| Policy 5 | Exists. Authorizes Morpho, the 1inch, KyberSwap and Aero routers (D-80; the pre-merger Aerodrome routers too), the zero address and fresh addresses that never held anything. So it acts as a blocklist: everyone may send, receive and pull except listed accounts. The list itself cannot be read without the registry's event history | Verified onchain |
| Policy admin | `policyAdmin(5)` is `0xEC0F05C174e54FBf0Fe16ad930a8AFEbCe612812`, an address with no code, so one key can add Morpho, our router or a user to the blocklist at once, for all 8 stocks | Verified onchain. Whose key it is is not verified |
| Recheck before SC-76 | 21 November 2026 at block 60365004: `b20-policy.live.test.ts` passes again (32 of 32), `policyAdmin(5)` is unchanged, and policy 5 also authorizes the deployer `0x7C7b...47D0` and the team Safe `0x5e40...f069`, which send the seed stock. The same day `make base-live-e2e` moved NVDAc through freshly deployed router and liquidator code, so new contract addresses pass the policy | Verified onchain |
| Executor check | `transferFrom` checks the caller under the executor scope. `approve` is not policy gated (Base Docs) | From Base Docs. The simulation below covers it |
| Pause | `isPaused` is false for transfer, mint, burn and seize on all 8 tokens. Pausing is per feature. The Coinbase oracle registry also has its own per token pause flag | Verified onchain at the read |
| Moves through Morpho and the routers | `eth_simulateV1` on the live node, per token: Morpho sends 1 base unit to a fresh address; the fresh address approves each swap router, the router pulls it with `transferFrom` and sends it back; then Morpho pulls it back with `transferFrom`. Every call succeeds. A pull without approval fails, so the simulation enforces the token rules | Verified by simulation, nothing sent |
| Local forks | Anvil 1.8.3 cannot run B20 tokens: the code is the single byte `0xef` and every call ends in `OpcodeNotFound`, with `--network optimism` too. Foundry fork tests cannot move Base stocks | Verified locally |

Result for Q-36: no listed stock blocks Morpho, the swap routers or a fresh contract today, so all 8 stay listed. This can change at any time, by one key, with no delay.

### Price feeds

Each Morpho oracle above is a ChainlinkOracleV2 that uses only `BASE_FEED_1`, with no second feed, no quote feed and no vault. That feed is the Coinbase feed named in Base Docs.

| Stock | Feed proxy (`BASE_FEED_1`) | Description | Answer at the read (8 decimals) | Multiplier in the registry |
|---|---|---|---|---|
| AAPLc | `0x787f13dEa48Db0897CbCDD985de77809D837F988` | Coinbase AAPL | 354.72 | 1.000500 |
| AMZNc | `0x06A8E4b3aBB3B7543d8396FB2B763d22820cB295` | Coinbase AMZN | 274.06 | 1.000000 |
| GOOGLc | `0x5bF49E0ffA937CE2FfF033c739aD7C634c4D34F2` | Coinbase GOOGL | 293.94 | 1.000377 |
| METAc | `0x6526aE6797A76123638b863AeE4dD27Ba4E4b27D` | Coinbase META | 624.87 | 1.000314 |
| MSFTc | `0xeB10A6c9aa7E537aEd766C08c35Dae35B321b18c` | Coinbase MSFT | 513.78 | 1.000000 |
| NVDAc | `0x04689a41629776563E6822F76f2e57D148d28513` | Coinbase NVDA | 154.54 | 1.000538 |
| SPCXc | `0x6A634B235903C4ad6376892180d6fF8612e3Fa68` | Coinbase SPCX | 146.72 | 1.000000 |
| TSLAc | `0xFaf869185383a24F8cb00e27BdA6b63B9905DCb4` | Coinbase TSLA | 391.04 | 1.000000 |

| Item | Finding | Status |
|---|---|---|
| Form | Proxy with `version()` 6, 8 decimals, one aggregator per feed | Verified onchain for all 8 |
| Owner | All 8 proxies are owned by one Safe 1.3.0, 4 of 9: `0xf0Db7318A51a21C413CaDd4AbDC1E8a500fE5B1b`. The same Safe owns Chainlink's ETH / USD (`0x71041dddad3595F9CEd3DcCFBe3D1F4b0a16Bb70`), BTC / USD and USDC / USD feeds on Base | Verified onchain on 19 November 2026 |
| Multiplier | The registry multiplier equals the token's own `uiMultiplier()` for all 8 (WAD, 1e18) | Verified onchain |
| Pause | `paused` is false for all 8 in the registry | Verified onchain at the read |
| Age | At 11:56 UTC on a Thursday (US pre-market) the last updates were 13 minutes (NVDA) to 11 hours (AAPL) old. Base Docs: 0.5% deviation or 24 hours in market hours, held when closed | Ages verified onchain. Heartbeat and deviation from Base Docs only |
| Weekly rhythm | Round history from 11 to 19 November 2026 (NVDA 415 rounds, MSFT 96, AAPL 33): the last write of the week came on Friday afternoon or evening ET, then nothing until Sunday 20:00 ET sharp, when every feed wrote. Gaps over the weekend: 49.4 hours (NVDA), 51.9 hours (AAPL), 52.0 hours (MSFT). The longest gap on a weekday was 17.2 hours (AAPL, Tuesday to Wednesday): a quiet stock does not write for most of a day | Verified onchain for these three feeds and this week. No holiday was in the range |
| Aggregator and phase | Every proxy is in phase 2, in front of an `AccessControlledOCR2Aggregator 1.0.0`. AAPL's phase 2 began on 5 August 2026, but its phase 1 aggregator still got rounds until 14 August 2026, so an old phase is not a record of what the proxy served (D-97) | Verified onchain on 20 November 2026 (phase and type for all 8, the overlap for AAPL) |
| History read (BE-97) | `getRoundData` through Multicall3 (`0xcA11bde05977b3631167028862bE2a173976CA11`) read every round of all 8 feeds from 23 October to 20 November 2026 with no gap in round ids: 4,177 rounds, from 204 (AAPL) to 887 (NVDA). Block time measured at 0.2 seconds. The public endpoint `https://mainnet.base.org` refused `eth_getLogs` from our machine, while `eth_call` worked | Verified on 20 November 2026 |
| Thanksgiving 2026 (BE-97) | Every round of all 8 feeds from 24 November 02:40 UTC, read on 26 November 18:35 UTC. The last writes came between 25 November 18:45 UTC (MSFT) and 26 November 00:53 UTC (SPCX); no feed wrote on Thanksgiving up to the read. So the feeds stopped by Wednesday 20:00 ET, the evening before the holiday, like the weekly stop on Friday 20:00 ET. Before that the feeds also wrote overnight (00:00 to 09:00 UTC), with gaps up to 9.0 hours (AAPL, 24 to 25 November). Early close on Friday 27 November (`feed-rounds --from 2026-11-27T12:00:00Z`, read on 28 November 11:55 UTC): 105 rounds over the 8 feeds after 12:00 UTC, and five feeds still wrote after the 13:00 ET close (18:00 UTC): GOOGL 18:02, NVDA 18:35, TSLA 18:41, SPCX 18:57, MSFT 19:27 UTC. The other three wrote last before it (AAPL 15:17, AMZN 16:04, META 17:03), as these feeds write on deviation and heartbeat. Nothing after 19:27 UTC up to the read. So the feeds did not stop at the early close; X Layer (below) shows the stop at 17:00 ET. Reopen (`feed-rounds --from 2026-11-27`, read on 1 December 08:22 UTC): all 8 feeds wrote first at 30 November 01:00 UTC, Sunday 20:00 ET sharp, after weekend gaps of 53.5 hours (MSFT) to 57.7 hours (AAPL) from their last Friday write. On Monday the quiet feeds again went long without a write: AAPL 14.0 hours (01:00 to 14:59 UTC), GOOGL 10.4 hours, MSFT 7.8 hours | Verified onchain on 26 and 28 November and 1 December 2026, from round history |
| Other feeds | Base Docs also list Coinbase MSTR `0xB3cE282CD188b35DA0E38D8Bc7d58e33173D202a` and Coinbase SNDK `0x388b0dC46C0Fb05A74BeE0994fa5b02c6Fcca2eA` (descriptions verified onchain). No Morpho market was found for these two, and their token addresses were not found | Not in scope until a market exists |

## X Layer (chain 196)

Read from the X Layer RPC (`https://rpc.xlayer.tech`, block 76329283), the Morpho API, Morpho Docs and Circle's docs on 19 November 2026 (SC-80 and SC-81). Every address below has code on X Layer mainnet at that block.

### Infrastructure (SC-80)

| Contract | Address | Status |
|---|---|---|
| Morpho (Blue core) | `0xeb00C490E888286357dC5B0a35D37D9260D11Ab5` | Verified onchain. Address from Morpho Docs and the Morpho API |
| AdaptiveCurveIrm | `0x5688FF1aBC4089cB69dC0F56727E696A49D77E24` | Verified onchain: `MORPHO()` is the core above |
| MorphoChainlinkOracleV2 factory | `0x625Eb26d759ef8077202d4a5A63098B4B28616Db` | Code present. Address from Morpho Docs |
| Vault V2 factory | `0x63D6eAc0d16D57dd131D9023ADb060277d3237d7` | Code present. Address from Morpho Docs |
| MorphoMarketV1AdapterV2 factory | `0xDD0FC0c74bd89A9C6623202473E75CbF472b33A4` | Code present. Address from Morpho Docs |
| MorphoVaultV1Adapter factory | `0xFb1887f36664AAc366FA2aCf1532d99f1743b851` | Code present. Address from Morpho Docs |
| MorphoRegistry | `0xe9F2A824Eb33B97D0F7b3266A569d71342104829` | Code present. Address from Morpho Docs |
| BluePublicAllocator (for Vault V2) | `0x1b7C60330E3aFe5bA876F518Ff14316EA497f683` | Verified onchain: `vaultV2Factory()` is the factory above |
| VaultBundlesV1 | `0xB9c332379D8Fba06b55e7ecF446E03a3365be8FE` | Code present. Address from Morpho Docs |
| MetaMorpho (Vault V1) factory | None | Morpho Docs list no Vault V1 section for X Layer, the v1.1 factory addresses of Ethereum, Base and Monad have no code here, and the Morpho API lists 0 Vault V1 vaults and 5 Vault V2 vaults on chain 196 (Gauntlet, Steakhouse, Spark). Verified on 19 November 2026 (Q-44) |
| USDC (native, Circle) | `0xB6CEceAB302E2E4948951eE7843FC24E92933061` | On Circle's official list for X Layer. FiatToken `version()` 2, 6 decimals, supply about 106 million. Every xStocks Morpho market lends it. CCTP domain 37 (standard and fast transfer) |
| Second USDC (`USD Coin`, 6 decimals) | `0x74b7F16337b8972027F6196A17a631aC6dE26d22` | Code present, supply about 775,000, owner and master minter one address. Circle says a bridged `USDC.e` exists on X Layer that it does not issue; that this is it is not verified. Not used by Levra |
| USDT | `0x1E4a5963aBFD975d8c9021ce480b42188849D41d` | Code present, `symbol()` "USDT", 6 decimals. Not used yet |
| Wrapped OKB | `0xe538905cf8410324e03A5A23C1c177a474D59b2b` | Code present, `symbol()` "WOKB" |
| Permit2 | `0x000000000022D473030F116dDEE9F6B43aC78BA3` | Code present (canonical address) |
| Multicall3 | `0xcA11bde05977b3631167028862bE2a173976CA11` | Code present (canonical address) |
| Safe 1.4.1 singleton | `0x41675C099F32341bf84BFc5382aF534df5C7461a` | Verified onchain: `VERSION()` is "1.4.1" |
| Safe 1.4.1 L2 singleton | `0x29fcB43b46531BcA003ddC8FCB67FFE91900C762` | Code present (canonical address) |
| Safe 1.4.1 proxy factory | `0x4e1DCf7AD4e460CfD30791CCC4F9c8a4f820ec67` | Code present (canonical address) |
| OKX DEX router | `0x7c5bee2a8091c3ef39072f64f18fac913060aeaf` | The `tx.to` of a v6 swap on chain 196 (OKX DEX API, 20 November 2026). Code present |
| OKX DEX approve contract | `0x8b773D83bc66Be128c60e07E17C8901f7a64F000` | `dexTokenApproveAddress` for chain 196 in the v6 supported chain list. Tokens must be approved here, not to the router: on a fork a swap reverted with only the router approved (Q-47) |

| Uniswap v3 SwapRouter02 | `0x4f0C28f5926AFDA16bf2506D5D9e57Ea190f9bcA` | Verified onchain: `factory()` is the Uniswap v3 factory `0x4B2ab38DBF28D31D467aA8993f6c2585981D6804` that holds the wQQQx / USDC pool, `factoryV2()` and `positionManager()` answer, `WETH9()` is WOKB, and the code holds the `exactInputSingle` selector of SwapRouter02. Found as the target of a real swap in that pool. Second swap target on X Layer (D-85) |
| Uniswap v3 QuoterV2 | `0xD1b797D92d87B688193A2B976eFc8D577D204343` | Source: Uniswap/contracts `deployments/196.md`. Verified onchain on 23 November 2026 by Dharu and Wangsit: code present, `factory()` is `0x4B2ab38DBF28D31D467aA8993f6c2585981D6804` (the same as SwapRouter02), `WETH9()` is WOKB `0xe538905cf8410324e03A5A23C1c177a474D59b2b`. A quote source for the Uniswap fallback (BE-81), not a swap target. In `packages/shared` as `xlayerExternal.uniswapQuoterV2` |
### Swap providers on X Layer (BE-81)

The backend's two X Layer providers, in `packages/swap` (23 November 2026):
- OKX DEX API v6, the main route: `/api/v6/dex/aggregator/quote` for prices and `/swap` for calldata, with `chainIndex` 196, our router as `userWalletAddress` and `swapReceiverAddress`, and the slippage in percent. Each request is signed: HMAC-SHA256 of timestamp, `GET`, path and query, base64, with the key, timestamp and passphrase as `OK-ACCESS-*` headers. The answer must name the OKX router as `tx.to` with no native value; our router approves the OKX approve contract (D-88). OKX answers HTTP 200 with its own `code`; `50011` is its rate limit. One request per 1.1 s and 50 a minute in the API (initial proposal; OKX's limit for our key is not verified).
- Uniswap SwapRouter02, the fallback: QuoterV2's `quoteExactInputSingle` for each fee tier (0.01%, 0.05%, 0.3%, 1%) with a pool, the best one built into `exactInputSingle`. Only wQQQx and wGOOGLx have a USDC pool with depth (read on 23 November 2026: wQQQx / USDC 0.05% holds 3,754 wQQQx and $586k USDC, wGOOGLx / USDC 0.05% holds 14.6 wGOOGLx and $2.4k); wNVDAx and wSPYx have none, so OKX routes those. The API lists Uniswap on X Layer always and OKX first when its keys are set; the best of the two wins each quote. The factory is read from SwapRouter02's `factory()`, so it is not kept in `addresses.ts`. The wGOOGLx pool is too thin for a position: on a fork (23 November 2026) a 150 USDC wGOOGLx buy through it moved the price more than the market's 2% limit and the API answered `HIGH_DEVIATION`, so wGOOGLx relies on OKX.

The X Layer RPC has no `eth_simulateV1`, but the xStocks are plain ERC-20 tokens, so the calldata is checked on an anvil fork (`packages/swap/test/xlayer-fork.test.ts`, run with `XLAYER_FORK_RPC_URL`; OKX joins with its keys). Run on 23 November 2026 around 04:00 UTC without the OKX keys: Uniswap buys 100 USDC of wQQQx and wGOOGLx and sells 95% back through our router's address, each delivering exactly its quote (0 bps), gas 168,000 to 361,000 per swap. Run again on the VPS around 04:30 UTC with the OKX keys (anvil from the `ghcr.io/foundry-rs/foundry` image): OKX delivers wNVDAx (buy 8 bps under the quote), wQQQx (4 bps under) and wSPYx (1 bp under), each sell exactly its quote, gas 268,000 to 586,000 per swap; Uniswap wGOOGLx exact again. Third run on the VPS around 09:30 UTC (anvil forked from `https://xlayerrpc.okx.com`, since `https://rpc.xlayer.tech` answered the fork's burst of reads with HTTP 403 from CloudFront): 5 passed, 1 failed, 2 skipped (Uniswap has no wNVDAx or wSPYx pool). OKX within 0 to 5 bps of the quote for wNVDAx, wQQQx and wSPYx, both ways, gas 430,000 to 910,000 per swap; Uniswap wQQQx and wGOOGLx exact (0 bps), gas 168,000 to 361,000. OKX wGOOGLx failed again: its buy reverts in the OKX router with custom error `0x2af96ae8`, which is `StalePrices()` (openchain signature database). OKX routes wGOOGLx through a JIT Router venue (table below), which checks the age of its own prices; on a fork those prices stop updating while block time moves on, so the revert is most likely the fork, not the route. Not verified: whether the same route reverts on the live chain when the venue's prices lag. If it does, the whole router transaction reverts and no funds move; the user pays gas only.

Depth table on X Layer (BE-81, `apps/keeper/src/dex/swap.ts`): the keeper measures the better of OKX and Uniswap when `keeper-xlayer` has the OKX keys, Uniswap alone otherwise. OKX requests of the keeper are spaced 3 s apart (initial proposal), since the key is shared with the API. Live run with Uniswap only on 23 November 2026 around 14:30 UTC: wQQQx mid 9 bps under the feed, buys and sells from $100 to $10,000 within 0 to 18 bps of the feed and 4 to 9 bps of impact; wNVDAx and wSPYx `NO_ROUTE` (no pool); the wGOOGLx pool is mispriced, its mid 44.7% under the feed and a $100 sell returning about 1% of its value. So the X Layer keeper needs the OKX keys, or its wGOOGLx mid price misleads the markets view and the soft layer (which then refuses wGOOGLx opens, the safe side). In production since the deploy of `8b7226c` on 23 November 2026 (14:38 UTC), with the OKX secrets copied to `keeper-xlayer`: the first run finished at 14:41 UTC and `/v1/196/markets` shows a DEX mid for all four stocks at 14:44 UTC: wGOOGLx -21 bps from the feed (so OKX, not the mispriced Uniswap pool), wNVDAx -77, wQQQx +16, wSPYx -7. The same deploy turned on the Uniswap fallback in the API's X Layer quotes.

API quotes on a fork (`apps/api/test/xlayer-quotes.fork.test.ts`, BE-81): the API, with X Layer as its chain, quotes a 100 USDC long (1.5x) and short (0.7x), each transaction runs on the fork from the user's address, then the full close. Run locally on 23 November 2026 around 11:30 UTC with Uniswap only (no OKX keys): the router accepts Uniswap's SwapRouter02 as a target; wQQQx long open and close and short open and close each land exactly on the preview (0 bps), gas 440,000 to 535,000 (about 70% of the quoted limit), Morpho position empty after the close, router left with no USDC and no stock. The short close buys about 3% more stock than the debt (first guess at the oracle price plus 2%, accepted up to 3% over the target), and that stock goes back to the wallet: 0.0035 wQQQx (about $2.2) on a 70 USDC short; `returnedRaw` counts only the USDC. Run on the VPS around 13:00 UTC with the OKX keys for wNVDAx (no Uniswap pool, so OKX only): the router accepts both providers; the short opens 9 bps under the preview's collateral (inside the 1% slippage) and closes exactly on it, gas 932,000 and 878,000 (about 70% of the limit), 0.0156 wNVDAx (about $2.1) back to the wallet. The long failed in the API's own simulation with `DeadlineExpired`, twice (the second time with anvil's `--block-time 1`, so the fork's block time was not the cause). The quote's deadline is the block time read at the start of the quote plus 120 s, and the long runs first, on a cold fork that fetches every contract of the OKX route from the public RPC before the simulation. Measured locally: the first quote on a cold fork takes 13 to 17 s, the next one 1 s; the VPS's link to the X Layer RPC is slower (earlier requests there ran past 15 s each), so the first quote most likely ran past 120 s. Measured on the VPS around 14:00 UTC once the test warmed the fork with a first quote: the first quote took 189 to 192 s, the second under 1 s, so the cause is confirmed. On the live chain a quote reads state in milliseconds, so this is a fork effect. Not verified: the wNVDAx long through OKX. Three warm runs between 13:50 and 14:10 UTC answered `HIGH_DEVIATION` (the OKX buy price more than the market's 2% from the oracle). The fork freezes the feed at the fork's block while OKX quotes the live market, and NVDA moved fast that hour: the X Layer feed read 136.63 at 13:17 UTC, 159.96 at 14:02 and 158.33 at 14:09 (about +16% in under an hour, then about 1% in 7 minutes). The production API's preview for the same 150 USDC long was -68 bps from the oracle at 14:02 and +32 bps at 14:09, inside the limit, but it stops at `LOW_LIQUIDITY` because our X Layer markets hold no USDC yet. The OKX buy calldata itself is verified for wNVDAx (swap fork test above), and the wNVDAx short opens and closes through OKX. The fork must finish within 30 minutes of starting anvil, since an open needs a feed younger than `maxOracleAge` and the feeds stop on a fork. The public endpoints refuse a fork's burst now and then (HTTP 403 or timeouts, all three seen on 23 November); a run that fails on "Could not read the chain" is the endpoint, not the API.

The listed xStocks markets and their IDs are under "Wrapped xStocks" below.

### Swap cost through OKX DEX (BE-81)

OKX DEX API v6 on chain 196, 20 November 2026 around 03:00 UTC, against the xStocks feed price, in basis points (positive: paying more than the oracle when buying, getting less when selling).

| Stock | Buy $100 | Buy $1,000 | Buy $10,000 | Buy $50,000 | Sell $1,000 | Sell $10,000 | Sell $50,000 | Venues at $1,000 |
|---|---|---|---|---|---|---|---|---|
| wQQQx | 10 | 12 | 17 | 28 | -4 | -1 | 15 | Caliber propAMM, Uniswap V3 |
| wSPYx | 6 | 3 | 11 | 28 | 4 | 10 | 28 | JIT Router, Uniswap V3 and V4 |
| wGOOGLx | 3 | 7 | 28 | 104 | 13 | 28 | 59 | JIT Router, Uniswap V3 and V4 |
| wNVDAx | 8 | 11 | 44 | 137 | 8 | 45 | 250 | Uniswap V3 and V4 |

The API needs a key, secret and passphrase, and no project ID; v5 is retired. Our ISPs (XL, Telkomsel) redirect `web3.okx.com` by DNS, so scripts resolve it through 1.1.1.1. Verified by quote only on this date.

### Circle CCTP V2 (BE-85)

Deposits into and withdrawals out of every Levra chain (D-54, D-110). Client in `packages/cctp`, routes in 03 "Deposits and withdrawals through CCTP".

| Fact | Value | Status |
|---|---|---|
| Contracts, the same on every EVM chain we list | TokenMessengerV2 `0x28b5a0e9C621a5BadaA536219b3a228C8168cf5d`, MessageTransmitterV2 `0x81D40F21F12A8F0E3252Bccb954D722d4c464B64`, TokenMinterV2 `0xfd78EE919681417d192449715b2594ab58f5D002` | Circle's docs, 24 November 2026. On X Layer read onchain the same day: `localDomain()` 37, `localMinter()` the TokenMinterV2. Read onchain on 25 November 2026 on Monad, Base and X Layer: code at all three, `localDomain()` 15, 6 and 37, `version()` 1, the messenger's `localMinter()` and `localMessageTransmitter()` are the two above. In `externalByChain` of `packages/shared` since SC-85's PR |
| Domains | Monad 15, Base 6, X Layer 37. Sources listed in `packages/cctp/src/chains.ts`: Ethereum, Avalanche, OP, Arbitrum, Base, Polygon, Unichain, Linea, Sonic, World Chain, Monad, Sei, HyperEVM, Ink, X Layer | Circle's docs, 24 November 2026 |
| Fast Transfer as a source | Yes on X Layer, Base, Ethereum, Arbitrum, OP, Unichain, Linea, World Chain, Ink. Not needed (standard is already fast) on Monad, Avalanche, Polygon, Sonic, Sei, HyperEVM | Circle's docs |
| Forwarding Service | Every listed chain is a destination: Circle mints on arrival, the user needs no gas there. Hook `cctp-forward`, version 0. Circle's service fee $0.05 per transfer, included in its `forwardFee` | Circle's docs |
| Live fees, 24 November 2026 | Base to X Layer: Fast 1.3 bps, forwarding 0.050489 to 0.050583 USDC. X Layer to Base: Fast 1.4 bps, forwarding 0.054022 to 0.055492 USDC. Standard 0 bps on both | Read from Iris `/v2/burn/USDC/fees` |
| Burn on an X Layer fork | 5 USDC to Base with the planned calls: approve, then `depositForBurnWithHook` 112,668 gas; `DepositForBurn` names domain 6, the recipient, max fee 56,332, finality 1000 and the hook | Fork test, 24 November 2026 |
| Iris limit | Above 35 requests a second Circle blocks the caller for 5 minutes. The API reuses fees for 30 s and a status for 5 s | Circle's docs; not hit |
| Time to arrive | 60 s shown in the app | Initial proposal, not measured. The first real transfer (BE-85 "Done when") measures it |

### Levra deployment on X Layer (SC-83)

Deployed on 22 November 2026 from the deployer `0x7C7b6639d9cb9Eb691de0Eb90146ff77cde947D0` (`forge script script/Deploy.s.sol` with `config/xlayer.json`): 41 transactions, all status 1, blocks 76536643 to 76536721, about 0.00036 OKB. Same addresses as on Base (same deployer and nonce): router `0xf5585feA7aeDC5e148201052f73139111810aA88`, risk manager `0x8354ff472d87C942f9186acc83e0600424272594`, liquidator `0x92Da4B8c28FE980aAd902b0824aef5D90d6BCBF7`, lens `0xa8d15000992Cd055E7731E884D91b16F2123A327`. 8 markets (long and short for GOOGL, NVDA, QQQ, SPY), one `ChainlinkSessionOracle` each. Read on chain the same day: code at all four, owner the deployer until the handover below, router keeper `0x4C180407D6F186DAd38c2258D3283C270403F875`, liquidator keeper `0x7DDdBE1bc0380451Cc97055C3B21f35219bcf399`, calendar poster `0x96ddD13205f48d2C975eC383fae579eE54Fbf99A`, oracle age poster `0x43A4C2ebc4fb9F8b21A03CC50EB57a62A62622cb`, fee recipient the team Safe, the GOOGL oracle returns a price. No vault (D-84). Sourcify 12 of 12 exact match; the OKX explorer is not checked yet. The binding list is `contracts/deployments/xlayer.json`, bundled as `@levra/shared/deployments/xlayer` (PR #115).

Handover started on 22 November 2026 (SC-55, `script/HandOver.s.sol`, 5 transactions, all successful): `TimelockController` `0xce171c460929433640f58dC5d3e9746Db00b420e` (2 days, proposer and executor the team Safe only, no outside admin, exact match on Sourcify); the Safe is guardian of the risk manager; pending owner of the risk manager, router and liquidator is the timelock. The deployer stays owner until the Safe accepts. Safe batches: `~/Desktop/levra-safe/xlayer-handover-step1.json` and `step2`, not in the repo. The OKX explorer verification form answered `SERVER_ERROR` 500 for the router on 22 November 2026; the OKLink API key page no longer exists (404), so the explorer check waited for a retry of the form. Retried the same day through the OKX explorer form (standard JSON input from Sourcify, compiler v0.8.28, MIT): 12 of 13 verified (risk manager, liquidator, lens, the 8 oracles, the timelock). The router still answers `SERVER_ERROR` 500 on every try, most likely its size with `via_ir` on OKX's compiler; it is an exact match on Sourcify. Step 1 executed by the Safe on 22 November 2026: `0xfa71c192e171d8b51ddbc6bbe7f358ab82b4f46be9e2a78a63e8be9bd339706f`; the timelock operation is pending and ready from 24 November 2026, 03:06:35 UTC (10:06 WIB). Step 2 executed by the Safe on 25 November 2026: `0x3a4876bba9b69340daebe007042c748c704e5bab0435566d9e4368776f0c5d70`, block 76818007. Read on chain the same day: owner of the risk manager, router and liquidator is the timelock, no pending owner; the Safe is proposer and executor, the deployer holds no role.

### Full long and short on an X Layer fork (SC-83)

`make xlayer-fork-e2e` on 20 November 2026: the real deployment script with `config/xlayer.json` on a local fork, then a user with 1,000 USDC:

| Step | Route | Result |
|---|---|---|
| Open NVDA long, $100 margin and $100 borrowed | OKX DEX (approve contract as spender, D-88) | 1.34104 wNVDAx collateral |
| Open QQQ short, $50 of stock | Uniswap SwapRouter02, wQQQx / USDC pool | Borrowed wQQQx |
| Close the long in full | OKX DEX | Debt and collateral 0 |
| Close the short in full | OKX DEX | Debt and collateral 0 |

The router ended with no USDC, wNVDAx or wQQQx. The user ended with 997.65 USDC and 0.00227 wQQQx (the buy back surplus), about $0.85 for both round trips. Calldata came from the live OKX DEX API; the transactions ran on the fork only. The OKX DEX router for the swap allowlist comes with SC-83.

### Stocks listed at launch (D-68)

| Stock | Wrapped token | Underlying xStock | Morpho oracle | Price feed (proxy) |
|---|---|---|---|---|
| wQQQx | `0x4C1AE29c159838fC1b224636E28E086EB69101f7` | `0xa753A7395cAe905Cd615Da0B82A53E0560f250af` | `0x110e7de022cb034d017806AA97d9B69B2023A61c` | `0x70149e006a03dF3739B8C37E4d80145Dea4c09F6` |
| wNVDAx | `0xa8ddb5Cd96b5222AFe198316E9A57CAA642850D5` | `0xc845b2894dBddd03858fd2D643B4eF725fE0849d` | `0x787f5aCC336AFB68f72F125a5E20B0f0849E27dd` | `0x761FE3B4C1043862bB0c53F5fAAe19F159F6b303` |
| wSPYx | `0xE7E553Cd128F0011777323A0b44a7b96EA1CB540` | `0x90A2a4c76b5D8c0bc892A69EA28Aa775a8f2dD48` | `0xB03Fa908cd4BaD0fa962929cdc53716Eff94b810` | `0xFf1Ad069D1500970e5f0e5375b011C24EA819950` |
| wGOOGLx | `0xf8c5308F80E459bb53d9EbE689854d9cBb2Caa6f` | `0xe92f673Ca36C5E2Efd2DE7628f815f84807e803F` | `0x40d4877fEDdc2bbAD31B1F5c33E724e33C5bc41B` | `0x64B67C4C176E78064E0470a062C83c17AE0FA779` |

Each Morpho oracle uses only `BASE_FEED_1` (no second feed, no quote feed, no vault). All four markets lend USDC.

Price scale for 18 decimal stocks: on 20 November 2026 (X Layer block 76387225), each of the four Morpho oracles above answered exactly our long formula, feed answer × 10^16 (`morphoOraclePrice` in `math.ts`, the same `SCALE` as `ChainlinkSessionOracle`), and the short formula gives one USDC = 10^8 / answer whole tokens. The same check on the eight Base oracles in the next section (Base block 59829408) gave feed × 10^26 for 8 decimal stocks. Verified by BE-92 (`packages/shared/limits.test.ts`).

### Price feeds

| Item | Finding | Status |
|---|---|---|
| Contract | Proxy (`version` 6, phase 1) in front of `AccessControlledOCR2Aggregator 1.0.0`, with 10 transmitters. Names end in "(Calculated)", 8 decimals | Verified onchain |
| Owner | Proxy and aggregator are owned by a Safe 1.3.0, 4 of 9: `0xd9F6f0C071AE8d804129309fa7bB371626eafb04`. Same owner for all four feeds. The same Safe owns the proxy and the aggregator of Chainlink's ETH / USD, BTC / USD, USDC / USD and OKB / USD feeds on X Layer, and all four xStocks feeds are listed as "TokenizedEquities" in Chainlink's feed directory for X Layer (`reference-data-directory.vercel.app/feeds-ethereum-mainnet-xlayer-1.json`, the data behind docs.chain.link) | Verified onchain on 19 November 2026. Answers Q-42 |
| Update rhythm | About one round every 1 to 3 minutes on weekdays, also outside US market hours (feed ages 71 to 206 seconds at 04:00 ET) | Verified onchain |
| Weekends | wNVDAx stopped from Saturday 14 November 00:59 UTC (round 11859) to Monday 16 November 01:00 UTC (round 11860), that is Friday 20:00 ET to Sunday 20:00 ET. So the feeds run 24/5 | Verified for one weekend on wNVDAx |
| Thanksgiving 2026 (BE-97) | Every round of all four feeds from 24 November 02:40 UTC, read on 26 November 18:35 UTC: NVDA 2,516, GOOGL 1,540, QQQ 1,390, SPY 915, with a write in every hour (one gap over an hour: SPY, 1.1 hours on 24 November). The last writes came at 26 November 00:57 to 00:59 UTC, then nothing on Thanksgiving up to the read. So the feeds stopped at Wednesday 20:00 ET, the same rule as the weekly stop on Friday 20:00 ET. Early close on Friday 27 November (`feed-rounds --from 2026-11-27T12:00:00Z`, read on 28 November 11:56 UTC): NVDA 468, GOOGL 278, QQQ 230, SPY 135 rounds, a write in every hour up to 21:00 UTC, fewer after the 18:00 UTC close (NVDA 88 in the 15:00 hour, 8 in the 21:00 hour). The last writes came at 21:47 (NVDA) to 21:59 UTC (QQQ), then nothing up to the read. So the feeds stop at the end of the after-hours session, 4 hours after the exchange close: 17:00 ET on an early close, 20:00 ET on a normal day. Our calendar posted 18:00 UTC for this close (BE-30), 4 hours before the stop, so the closed regime started early, the safe side. Reopen (`feed-rounds --from 2026-11-27`, read on 1 December 08:22 UTC): all four feeds wrote first at 30 November 01:00 UTC, Sunday 20:00 ET sharp, after weekend gaps of 51.0 to 51.2 hours, then a write in every hour except SPY (four gaps of 1.2 to 1.5 hours overnight) | Verified onchain on 26 and 28 November and 1 December 2026, from round history |
| Bounds | `minAnswer = 1`, `maxAnswer` near the int192 maximum, so the aggregator has no useful price floor | Verified onchain. Our adapter needs its own bounds (D-69) |
| History read (BE-97) | All four feeds are in phase 1 and their round 1 was written on 23 October 2026 (22:43 to 22:50 UTC), so their whole history fits in the 28 day backfill. Read on 20 November 2026 with no gap in round ids: 39,994 rounds (NVDA 16,436, QQQ 8,363, GOOGL 10,898, SPY 4,292). Block time measured at 1 second. The public endpoint `https://rpc.xlayer.tech` allows `eth_getLogs` over about 100 blocks only, and answered HTTP 403 for about a minute after the backfill's burst of calls, then recovered. `verify:data` hit its rate limit on the VPS while the indexer shared the endpoint; it now pauses 500 ms between log queries on X Layer (`VERIFY_PAUSE_MS`, initial proposal: the limit itself is not measured) | Verified on 20 November 2026 |

### Wrapped xStocks (all four checked on 19 November 2026)

| Item | Finding | Status |
|---|---|---|
| Form | ERC-4626 style wrapper over the xStock, 18 decimals. The wrapper rate absorbs the underlying multiplier, so balances do not change by themselves. 1 wrapped token converts to 1.0017 NVDAx, 1.0035 QQQx, 1.0075 SPYx and 1.0024 GOOGLx | Verified onchain |
| Same code | All four wrappers share one implementation (`0x76c6851ea0b2741eedcbbed240715e8817e85583`) and all four underlying xStocks share another (`0x65c40d624af3b18c109fbf87b7deff34cdc5f19b`) | Verified onchain |
| Upgrades | Transparent upgradeable proxies with separate admins: wrapper `0x312063009e74142339edc92bcff6cfcfaa958bfa`, underlying `0x696c685a02a1fc6e2aacbe26cd6695f4f4a6a085`, the same for all four. The token rules can change | Verified onchain |
| Pause | All eight contracts have `pauser()` = `0x8768cDA7A463DAe1baA6b2500EFB025ebd7FFC50` (a Safe, threshold 2) and `isPaused()` = false. A pause can block closes, as on Base. Read again on 2 December 2026: the pauser of wQQQx and QQQx is `0x797F20b220f37a4A7eF68896Df5c85417A99bb19`, no code and nonce 0 | Verified onchain |
| Sanctions | The underlying has `sanctionsList()` = `0x615Dd3B9445A94334C1579F68115042D77CC7c44` (Sourcify name `SanctionsListDeployment`, `isSanctioned(address)`), the same for all four. Morpho is not listed. On a fork, adding a contract to the list makes a wrapped token transfer to it revert, so the list reaches the wrapped token too | Verified onchain and on a fork (`test/XStocks.t.sol`) |
| Owners | The four wrappers and the sanctions list are owned by `0x49754062E35f7591B93cc4F9915965be89643a65`, a Safe 2 of 3. Read again on 2 December 2026: wQQQx is owned by `0x167c50Eb35E73AAC8eCe1cF04dC54644bB4d7c52` and the wrapper proxy admin by `0x68140991A0AEbA8a3B0D79D6b4480BCE567b11A6`, both with no code and nonce 0; the sanctions list is still the Safe's. The date of the change on X Layer was not looked up | Verified onchain |
| Moves through Morpho | On a fork at block 76327204, each wrapped token goes from Morpho to a contract standing for our router, is supplied as collateral and withdrawn on its listed Morpho market, is pulled with `transferFrom` by a contract standing for our liquidator, and goes back | Verified on a fork (`test/XStocks.t.sol`) |
| Morpho on X Layer | Morpho core `0xeb00C490E888286357dC5B0a35D37D9260D11Ab5`, IRM `0x5688FF1aBC4089cB69dC0F56727E696A49D77E24` (from the Morpho API). Listed markets lend USDC `0xB6CEceAB302E2E4948951eE7843FC24E92933061`: wNVDAx 77%, wQQQx 86%, wSPYx 86%, wGOOGLx 77%, each about half borrowed | Read from the Morpho API and the fork. The full address check is SC-80 |

### TapeOut transistors (Q-40)

Read from the X Layer RPC on 19 November 2026, plus community repos (tapeout-forge `docs/COSTS.md`, fabx-minter, fusebox, lingxi). Updated on 23 November 2026 with the BE-82 fork run, the TapeKit source (commit `37c617e`) and Cerebr's `TAPEOUT.md`, and on 24 November 2026 with the mainnet run. There is no official TapeOut document on this.

| Item | Finding | Status |
|---|---|---|
| Tape out needs transistors | A processor's `tapeout(bytes netlist, uint32 nIn, uint32 nOut)` is payable and reverts unless the caller holds at least as many transistors as the circuit has gates. They are burned. One gate is one transistor | Verified from the revert data reported in tapeout-forge, not run by us |
| Tape out fee | `TAPEOUT_FEE()` = 0.0013 OKB on both processors below, plus gas | Verified onchain |
| FAB-Genesis processor | `0x87BFCa3494Aa228fF589ab9B642143A5e8c8F9a6`, transistors `0xBe6f94115D32f3AC3252bc4626573e739bEeb714`: 1,000,000 of 1,000,000 minted, sold out | Verified onchain |
| OrderGuard processor (used by Fusebox) | `0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355`, transistors `0x8e71FC45ff47E5a7bA1ad2960793ebAdD2739D9e`: 785 of 10,000 minted, so 9,215 left and shared with every other builder. `mintPrice` 0.0001 OKB per transistor, `protocolFee` 0.00066 OKB per mint transaction | Verified onchain |
| Factory | `0x1f09DAeFA827f02CBb40967cc91b259763760761` (from TapeKit), 443 processors on 23 November 2026. `createCPU(name, symbol, story, transistorSupply, mintPrice)` makes a processor with its own transistor supply and mint price, both set by the creator (BE-82) | Verified on a fork on 23 November 2026 |
| Own processor, paid in BEM | Since the factory upgrade at block 75,368,048 (8 November 2026, implementation `0xb41c…293d` to `0x336e…ae2a`), `createCPU` refuses OKB and pulls `deployFee()` = 0.1 BEM through `transferFrom`. Processors made since then use a new transistor contract whose `mint` also pulls BEM: `amount * mintPrice + protocolFee`, with `protocolFee` 0.01 BEM per call. BEM is `0x60e62Efa9405d6873C5deaBD4E6CC91c25363952` (8 decimals, `factory.bem()`); TapeOut's protocol wallet holds about 415. Caps in the factory: `MAX_DEPLOY_FEE` 100 BEM, `MAX_MINT_PRICE` 10,000 BEM, `MAX_PROTOCOL_FEE` 10 BEM per call. No TapeOut document mentions the change; TapeKit's pinned factory implementation is still the older one | Verified on a fork on 23 November 2026 (revert `ERC20InsufficientAllowance` from the factory, then a full run) |
| BEM price | Two swaps through the OKX DEX router on 23 November 2026 around 14:45 UTC: 5.632 BEM for 0.6469 OKB and 0.2788 BEM for 0.0315 OKB, so about 0.113 OKB per BEM. Bought through OKX DEX on X Layer | Read from the two transactions, not a quote |
| TapeOut path on a fork (BE-82) | `packages/tapeout/test/xlayer-fork.test.ts`: our own processor (supply 1,000,000, mint price 0), 56 NAND minted, an 8-bit `a < b` circuit (7 NAND per bit) taped out, `eval` right on six pairs, its container opened, and one TapeSend message sent from that container. Gas: `createCPU` 686,517, mint 171,399, tape out 394,675, open 167,256, send 180,561. Fees: 0.1 BEM, 0.01 BEM, 0.0013 OKB, 0.08 OKB, and none for the message. The TapeSend hub (`isSealed` false, implementation `0xf6b8…9261`, not the one TapeKit pins) accepts the new processors: our processor's code hash is the same as processor 442's on the live chain | Verified on a fork on 23 November 2026 (anvil from `https://rpc.xlayer.tech`) |
| TapeSend | `send(circuits, tokenId, to, ref, payload)` on the hub: the caller must hold the circuit NFT, the circuit's container must be open (opener `0x536add8f30f03b69f6fbf29d425a816a0dc50106`, `FEE()` 0.08 OKB, once per circuit, anyone may pay), the payload is at most 16,000 bytes and not parsed. The hub keeps `(from, block, time, keccak256(ref, keccak256(payload)))` per message; the payload itself is only in the `Sent` event. No fee per message. `to` is `uint32(0) ‖ uint64(chainId) ‖ container` | Read from the TapeKit source (`send/contracts/src/DeWebHub.sol`) and verified on the fork |
| Wall Street Clock circuit (BE-86) | `packages/tapeout/src/clock.ts`, built from `calendar.ts` for New York dates 2026 to 2030: 4,850 NAND. Input: UTC day since 1970-01-01 (16 bits) then UTC minute of the day (11 bits, below 1440), LSB first. Output: session in the order of `Session` in 03 (3 bits; UNKNOWN outside 2026 to 2030), then holiday, weekend and early close flags of the New York date. Holidays, early closes and daylight saving are tables inside the circuit; the weekday is the day mod 7. On the fork: tape out 14,132,243 gas, `eval` 11,213,263 gas, seven moments read onchain equal to `calendar.ts`. The unit test compares it with `calendar.ts` every 37 minutes over 2026 to 2030 and on every 5-minute step (plus the minute before) around each holiday, early close and daylight saving change | Fork and unit tests on 23 November 2026. On mainnet as circuit 1 of the Levra processor since 24 November 2026 (BE-82 row below) |
| Risk circuit (BE-83, D-112) | `packages/tapeout/src/risk.ts`, one circuit per set of limits (hard limit, open and closed soft limit; a plain Morpho market has the hard limit only). Input, LSB first: debt (80 bits) and collateral value (80 bits) in loan token base units as Morpho counts them, the oracle session (3 bits, order of `Session` in 03) and the pre-close flag (1 bit). Output: healthy, closed regime, at or under the soft limit that applies now, at or under the open soft limit, at or under the closed soft limit. Each check is `debt × m ≤ value × n` with the limit reduced to a small fraction, which is exactly `positionLtvWad ≤ limit` with its rounding. Size for the 04 limits: aQQQ 8,522 NAND, aBIL 7,770, aHOOD 7,789; plain Morpho 2,267 (62.5%) to 5,469 (86%). On the fork (aQQQ): tape out 24,731,954 gas, `eval` 19,839,367 gas, eight positions read onchain equal to `math.ts`. The unit test compares every 04 limit set and four Morpho LLTVs with `math.ts` on 2,000 positions each, half of them on a limit and one unit either side, and `healthy` with `morphoIsHealthy` at real oracle prices. Liquidation price is not in the circuit: it needs a full division, too large in gates | Fork and unit tests on 24 November 2026. On mainnet as circuits 2 and 3 of the Levra processor (the two X Layer limit sets) since 24 November 2026 (BE-82 row below) |
| Clock session rules | Overnight 20:00 to 04:00 when the next day trades (also the evening of a holiday or a Sunday before a trading day), pre-market 04:00 to 09:30, regular 09:30 to 16:00, after-hours 16:00 to 20:00; on an early close regular ends 13:00 and after-hours 17:00, then closed. Weekends and holidays closed | Hours from the Market sessions table above. The holiday evening and the early close after-hours end are initial proposals, not verified against Anchored or a venue |
| Levra on X Layer mainnet (BE-82, D-113) | Run on 24 November 2026 by `deploy/tapeout.sh` from the TapeOut key `0x5A04bBda155BF83a4675f7561aa2015b442DC5e5` (made on the VPS, funded by Wangsit). Processor "Levra" (LEVRA): circuits NFT `0x4D5Bf68e1362046B0281b9bA678345b7FD2aAa5c`, transistors `0xa2B8315F62CF21f702aFc2343E92850dc805Afbf`, supply 60,000, mint price 0, all 60,000 minted to the key. Circuit 1: Wall Street Clock 2026 to 2030, 4,850 NAND, 14,171,243 gas. Circuit 2: risk 77% / 73% / 70% (GOOGL, QQQ, SPY long and short), 8,522 NAND, 24,736,754 gas. Circuit 3: risk 62.5% / 58% / 50% (NVDA long and short), 7,789 NAND, 22,629,227 gas. `eval` read back 9, 14 and 14 moments or positions, all equal to `calendar.ts` and `math.ts`. Container of circuit 1: `0xd2738E919bCE30a7EF36b26f51c8297352a41Ed4`; TapeSend message 0 sent from it. Since 27 November 2026 the key owns circuit 1 only; circuits 2 and 3 are held by the team Safe (next row) | Verified onchain on 24 November 2026: every receipt status 1, `ownerOf` 1 to 3 is the key, inbox count 1 |
| Circuit handover (BE-84) | Run on 27 November 2026 by `deploy/tapeout.sh handover --to 0x5e40f4Be2dEF4900Aa7BBe0eb8B7ba733c1Cf069 --confirm` with keeper-xlayer stopped. The plan read the Safe's threshold as 2. Circuit 2 `0x6ba180a38d840137ce4a230bb2d4db2e15de10f1e968166b5c0719c7f58803f8` (block 77,006,860), circuit 3 `0x6f9a53d0bc929df96236ffd9ec8a327f947d07650ee183ac1812e5c3e1238f6c` (block 77,006,862), both `transferFrom` from the key to the team Safe, about 10:38 UTC. Owners now: circuit 1 the key `0x5A04bBda155BF83a4675f7561aa2015b442DC5e5` (TapeSend sends from it), circuits 2 and 3 the team Safe. `eval` is a public view, so the API and keeper read all three as before | Verified onchain on 27 November 2026: `ownerOf` 1 is the key, `ownerOf` 2 and 3 the Safe, both transfers found as `Transfer` logs of the processor |
| Transactions of the BE-82 run | Processor `0x822d57b344f1b66f40622a098ed615700d4f20a8dc2c1fcce4b5662557d936f6` (block 76,753,430), mint `0xfd5704041c5f91465310a94ee353ffd6aa6d8f2353bac344f1b4685372032ed1`, circuit 1 `0x99f45dee7491fbeeaa7fac57ce73d1fb91fbe9e6cf403c0171496c9768f04996`, circuit 2 `0xf49c405b36bb3b9b79a0cac199566da49f283610ec0263e0f72e55da3e7a9cd0`, circuit 3 `0x84bb19f6cdec881e873e39b72117cbdc44e0e0a7647c86e52eba6f8441958e9b`, container `0xdb264111d382401a908e58223b8a76df72cb366de6cbef66ad4a84c066e64568`, message `0xd7cab7eb11f212d378e62b3b381a43011b12c31a169a97e0b36226c9477195f4` (block 76,753,458). Nine transactions in all with the two BEM approvals | Verified onchain on 24 November 2026 |
| Cost of the BE-82 run on mainnet | 0.11 BEM (processor 0.1, mint fee 0.01) and 0.085159 OKB: 0.08 container, 3 × 0.0013 tape out, 0.001257 gas at 0.02 gwei. Left on the key: 0.034841 OKB and 0.04718187 BEM, kept for TapeSend receipts (BE-84) | Measured from the balances and receipts on 24 November 2026 |
| Next close from the clock circuit (D-113) | The X Layer calendar poster reads the next close from circuit 1 (`closeFromClock` in `apps/keeper/src/calendar/clock-circuit.ts`): one `eval` per day for whether it trades, two to four for the close minute. Read on mainnet on 25 November 2026: 2026-11-25 21:00 UTC, the same as `calendar.ts`, in 5 `eval` calls (0.9 s) through `rpc.xlayer.tech`. Answers are kept in memory, since the circuit does not change | Verified onchain on 25 November 2026 |
| TapeSend receipts (BE-84, D-116) | The hub does not check that `to` is a container: a plain wallet's endpoint `uint32(0) ‖ uint64(196) ‖ wallet` receives messages. A close receipt sealed to one key (TAP-10 v2) is 323 bytes and its `send` used 170,468 gas, about 0.0000034 OKB at 0.02 gwei, so the 0.034841 OKB left on the key covers about 10,000 receipts. `publishKey` on the hub is open only to holders of a circuit with an open container, so a user cannot publish a TapeSend key there; Levra keeps the receipt public keys in its own database. The sealing code matches TapeKit's test vectors byte for byte (TapeKit `send/module` at commit 37c617e) | Wallet endpoint, gas and opening verified on a fork of X Layer on 25 November 2026 (`packages/tapeout/test/receipt.fork.test.ts`). The cost per receipt assumes the 0.02 gwei of the BE-82 run. Not yet sent on mainnet |
| Other chains | TapeOut also runs on Base (same addresses as X Layer: factory, container opener, SiteRegistry, DomainBinding, TapeSend hub proxy `0xe61A9C7213a6Aa616C246a2B569e555B417b25ee`) and on BNB Smart Chain. Not on Monad. `cpuCount` is 106 on Base and 438 on X Layer | Code and counts verified onchain on 21 November 2026; addresses from the TapeKit README |
| Reading a circuit | `eval`, `step` and the netlist reads are used by other apps without a wallet or transistors | From community repos. Not tested by us |
| Size risk | With our own processor the transistor supply is no longer the limit; gas is. Measured by Cerebr (TAPEOUT.md): a tape out costs about 210,000 gas plus 2,900 per gate (10,000 gates: 29 million), and `eval` about 50,000 plus 2,500 per gate (10,000 gates: 23 million). The X Layer block gas limit is 210 million. A 64-bit multiply as plain gates is tens of thousands of gates, near the gas cap of most RPC `eth_call`s. A comparison of values computed off-circuit is 7 NAND per bit (448 gates for 64 bits, measured for 8 bits) | Gas per gate from Cerebr, not measured by us beyond 56 gates; the comparator size is measured |
| Upgrade risk | The factory and the TapeSend hub are upgradeable by TapeOut's 5 of 5 multisig and not sealed. The factory already changed its payment token once without notice. A change can stop our proofs or new tape outs, never user funds (D-55) | Verified onchain (`isSealed` false) |

## Name and domains

Levra uses `levra.finance` (D-96); its records are in the Domain row under "External services on Monad". The table below is the search from before that choice.

Checked by DNS lookup on 13 October 2026. A domain with no name servers may be free, but only a registrar can confirm.

| Name | State |
|---|---|
| `levra.com`, `levra.io`, `levra.xyz`, `levra.app`, `levra.trade`, `getlevra.com` | In use (they resolve) |
| `levra.fi`, `levra.finance`, `levra.markets` | No name servers found |
| GitHub user `levra` | Taken since 2018 |
| GitHub names `levra-finance`, `levrafi` | Not found, so likely free |

## Coming up

| Who | What | Meaning for us |
|---|---|---|
| xStocks | Announced more than 1,100 stocks for Monad on 6 October 2026 | A source of new stocks and users. The design must be able to accept other issuers |
| Aave V4 | Proposal for a stock lending market on Monad, still at forum stage, with a $15 million incentive | A competitor for loans backed by stock collateral. Cannot borrow stock |
| HelloTrade | Leveraged stocks up to 40x, alpha stage | The closest competitor for long and short, uses futures contracts |
