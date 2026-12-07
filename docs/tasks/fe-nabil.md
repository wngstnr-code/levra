# Frontend tasks (Nabil)

Folder: `apps/web/`.

Marking: `- [ ]` not started, `- [~]` in progress, `- [x]` done. Tick the box in the same PR as the work.

Required reading before you start: 01-product.md (especially the seven flows and "What must always be shown to the user"), 02-architecture.md, 03-interfaces.md.

Four rules for the frontend:

1. No fake numbers on screen. Before the backend is ready, read directly from the chain. If data is not there yet, show an empty or loading state, not sample numbers.
2. All money math uses integers (`bigint`). Fractions only appear when displaying.
3. Do not rewrite the formulas. Use `packages/shared/math.ts`.
4. Before the wallet opens, the user has already read, in plain sentences, what they are about to sign.

---

## M0. Foundation and spikes

- [x] **FE-01 · Set up `apps/web`**
  - Do: Next.js project; Tailwind; style and type checks; CI on GitHub Actions; a preview deployment for every PR.
  - Done when: an empty page is deployed and every PR gets a preview address.
  - Note: `apps/web` exists with Next.js 16, Tailwind 4, ESLint, type checks, Vitest and a CI workflow (`.github/workflows/web.yml`). Hosting: Vercel project under Wangsit's account (an import from Nabil's Hobby account failed on the private repo), root directory `apps/web`, live at `https://levra-mon.vercel.app`. Sign-in works on the Vercel domain after adding it to the Privy allowed domains. Vercel posts a preview address on every PR (seen on PR 25). Done on 13 October 2026. `apps/web` uses TypeScript 6 because typescript-eslint does not support TypeScript 7 yet.

- [x] **FE-02 · Wallet and network**
  - Do: connect a plain wallet on Monad (chain 143); sign in by email or passkey without an existing wallet (D-16); switch network automatically; show the MON and USDC balances. The provider is Privy (D-22). Confirm with Wangsit that its embedded wallet is a normal key wallet, because that decides whether the signature path in 03 section 3 works.
  - Done when: both sign-in paths work, real balances show, a user can export or recover the created wallet, and the wallet type finding is recorded under Q-02 in 09.
  - Note: provider chosen: Privy (D-22). Its documentation says the embedded wallet is a normal key wallet that supports typed-data signing and export. Built: Privy with wagmi, sign-in by wallet, email or passkey, an embedded wallet for users without one, automatic switch to Monad, MON and USDC balances, export of the embedded wallet key. Done on 13 October 2026 with the Privy app ID: sign-in by email, passkey and external wallets (Rabby and others) works, an embedded wallet is created for users without one, MON and USDC balances read from Monad, and export of the embedded wallet opens Privy's export window with the recovery phrase. A `signTypedData` call is not run yet. It is checked in FE-11 with the first-use signatures. The Privy dashboard must list each origin exactly, for example `http://localhost:3000` (not `https://`). Without `NEXT_PUBLIC_PRIVY_APP_ID` the app shows "Sign-in unavailable" and chain reads still work.

- [x] **FE-03 · Markets page with data straight from the chain**
  - Do: read the price and market session of QQQ, HOOD and BIL directly from the Anchored oracle (address and data layout in 05). Show them in a simple list.
  - Done when: real prices and market sessions show and change with the chain, without a backend.
  - Note: done on 13 October 2026. `/markets` reads `latestPrice` for every stock in `packages/shared/markets.ts` every 10 seconds and shows price, best bid and ask, session and source quote age. Checked against mainnet: aQQQ $741.45, aHOOD $108.75, aBIL $91.51, all `PRE_MARKET`, quote age 16 minutes. A stale price flag is left to FE-13, which uses `oracleStale` from the API.

- [x] **FE-04 · Screen design**
  - Do: wireframes for all pages in 02 and the seven flows in 01; a component list; all states of each screen (loading, empty, error, stale price, market closed, pre-close window, restricted region); colors, fonts and spacing as one system.
  - Done when: Wangsit and Dharu have seen it and there is no data that a screen needs but is missing from 03. If there is, propose an addition to 03 now.
  - Note: a first written draft of every screen, its data, actions and states is in `docs/10-screens.md`, with a list of data the API does not provide yet. Nabil still has to review it, design the layouts and the design system.
  - Note: low-fidelity wireframes of every screen are in Figma, all on one page: https://www.figma.com/design/GaE4wHi18JRAhXl1obEpbY (13 October 2026). Sections: foundations and kit, entry and gates, markets, trade, trade transaction states, positions, earn, deposit and withdraw, settings, help, shared states. Each screen has a note with its data source, states and the task it belongs to. Still open: review by Wangsit and Dharu, mobile layouts.
  - Note: the visual design is on the page "Design" in the same Figma file (13 October 2026): a design system (reference analysis, colour tokens, SF Pro type scale, components, shape and motion rules) and every screen in a dark, pastel bento style with equal card edges and Apple-style continuous corners and glass sheets. An "Apple first" variant was tried and not chosen.
  - Note: Wangsit and Dharu reviewed and approved the wireframes on 14 October 2026. The data the screens need that 03 does not have yet is listed in 10-screens.md (a list of transfers per user, the liquidation collateral and bonus in history). Mobile layouts are built in code (FE-51) and not drawn in Figma.

- [~] **FE-05 · Design system in code**
  - Needs: FE-04 (the Figma page "Design").
  - Do: the design tokens (colours, type, radius, motion) as Tailwind theme values in `apps/web/app/globals.css`; the font stack (SF Pro on Apple devices, Inter elsewhere); base components in `apps/web/components/ui/` (button, card, change pill, session badge, money with faint decimals); the header with a live market session; existing screens moved onto the tokens.
  - Done when: the tokens and base components match the Figma design system, and no screen uses colours outside the tokens.
  - Note: built on 13 October 2026 on `fe/FE-05-design-system`. Checked by build and the generated CSS. Not verified: the wide display width (`font-stretch`) only works with Apple's system font, and continuous corners (`corner-shape`) only work in browsers that support it; other browsers show normal width and normal rounded corners. A visual check in the browser by Nabil is still open.

- [~] **FE-06 · Logo and app icon**
  - Needs: FE-04 (the visual style on the Figma page "Design").
  - Do: a mark and a wordmark for Levra on the Figma page "Brand", checked on dark and light, as an app icon and at 32 px and 16 px. The wordmark uses a font whose license allows a logo (not SF Pro). Then the files in `apps/web`: favicon, app icons and the header lockup.
  - Done when: the team picks one concept, and the app shows the logo in the header, the browser tab and the home screen icon.
  - Note: four concepts (Lever, Rising L, Bento L, Pivot L) and three open-license wordmark fonts were drawn on 14 October 2026 on the page "Brand". A second round (Long and short, Session, The gap, Lift, Badge) ties each mark to one thing Levra does, and a "References" frame collects the team's examples. Round 3 is custom lettering after Nabil's references (starz, brhd): heavy lowercase "levra" on League Spartan Black (OFL) with letters pushed into each other, a thin knockout gap and an optional lime seam, upright and italic. Round 4 follows Nabil's reference of a square cut into an L and a blade: corners rounded except the bottom-left, with the blade tip as an arrow (V1), a price line (V2) or a price line ending in an arrowhead (V3). Round 5 keeps the reference shape as one connected piece with every tip rounded except the bottom-left corner, and gives the middle blade an arrowhead (R2 inside the square, R3 and R4 breaking out of the corner). Nabil chose mark R1 (no arrow). Round 6 pairs it with an uppercase heavy italic "LEVRA" in six open-license fonts, with one balance rule: the mark is 1.25 times the cap height and the gap is one third of the mark. Nabil picked Chivo Black Italic. The final assets are the components on the frame "Logo · final" (Logo/Mark, Logo/Wordmark, Logo/Lockup, Logo/App icon). In the app: `components/brand/Logo.tsx` (header lockup), `app/icon.svg` (browser tab), `app/apple-icon.png`, `public/icon-192.png`, `public/icon-512.png` and `app/manifest.ts` (home screen). Open: Wangsit and Dharu to confirm the logo.

---

## M1. Core long

- [~] **FE-10 · Markets page**
  - Needs: BE-02. Data from BE-11; before that, straight from the chain.
  - Do: a list of stocks with price, market session, current limit, maximum leverage, borrow rate, available funds, and DEX-to-oracle deviation.
  - Done when: all numbers match `GET /v1/markets`; prices change through the stream without a reload.
  - Note: built on 13 October 2026 (`fe/FE-10-13-m1-core-long`): `/markets` reads `GET /v1/markets`, keeps prices current from `/v1/stream` (server-sent events), and shows price, session and quote age straight from the oracle when the service is not configured. Limits and rates are never filled with stand-in numbers. Waiting for the staging API to be hosted, with CORS, to check against `/v1/markets` (blocker in PROGRESS). On 14 October 2026 it ran against the Railway staging API from localhost: live markets, DEX price, rates and caps load. The deployed app still needs `NEXT_PUBLIC_API_URL` on Vercel (blocker).

- [~] **FE-11 · Long form**
  - Needs: SC-03, BE-02. Quotes from BE-12; for tests on the local fork it needs SC-14.
  - Do: inputs for amount and leverage with their limits; a pre-confirmation summary with all items in Flow 2 in 01; the approval steps (USDC approval and Morpho authorization) combined into one confirmation when possible; a transaction tracker; a result screen; translation of every contract error into a plain sentence; the quote is requested again when it goes stale; the confirm button disappears when there is a `block` warning.
  - Done when: opening a long works on the local fork and on mainnet staging; the transaction data from the backend is checked first (the target must be the router address from `packages/shared`).
  - Note: built on 13 October 2026: `/trade` with margin, leverage within the market maximum, slippage, the summary of Flow 2 (stock and value, debt, exchange vs oracle price, impact, fee, LTV ring against soft and hard limits, liquidation price and distance, gap scenarios), a details sheet, first-use signatures in one confirmation (D-20), approvals when a token has no permit, a transaction sheet with plain sentences before the wallet opens, re-quoting before expiry, and a hidden confirm button on a `block` warning. Every transaction is decoded and checked against the router address and the market on screen before the wallet sees it (D-19). Contract errors become sentences in `apps/web/lib/i18n`. When the service has not answered, the leverage range and the position cap come from RiskManager (`currentSoftLtv`, `config`) through `maxLeverageE2` in `math.ts`, so the slider works without the service (found while testing in Chromium: the slider was stuck at 1×). Not yet run against the API: waiting for staging hosting and CORS. `signTypedData` with the Privy embedded wallet (Q-02) is checked on the first real run. On 14 October 2026 against staging: the form opens (a missing eligibility route now means the gate is off), but most quotes come back 429 from the KyberSwap limit on the server (blocker for Dharu). Also on 14 October 2026: after a 429 the quote waits for the `Retry-After` time instead of asking again every 15 s, and without a wallet the summary asks to sign in.

- [~] **FE-12 · Positions page**
  - Needs: BE-14.
  - Do: a list of positions with value, debt, profit and loss, an LTV bar (with marks for the soft limit and the hard limit), and the distance to the liquidation price; actions to add collateral, remove collateral, reduce and close; history.
  - Done when: all four actions work on staging; the position changes on screen within a few seconds after the transaction.
  - Note: built on 13 October 2026: `/positions` with total equity, a card per position (LTV ring with soft and hard marks, value, debt, equity, entry, P&L, liquidation price and distance, worst gap), and a manage sheet for add, remove and repay (`/v1/quote/collateral`) and reduce and close (`/v1/quote/close`). The history tab explains each item in a sentence. Waiting for staging hosting and CORS to run the four actions.

- [~] **FE-13 · Always-visible states**
  - Do: a market session badge on all pages; a banner when the oracle price is stale; a banner when the backend or the keepers have a problem (from `/v1/status`); one consistent error message style.
  - Done when: each state can be triggered and shows correctly.
  - Note: built on 13 October 2026: the session badge is in the header on every page, read from the oracle. Banners for no service, an unreachable service, a stale price and background services behind (`/v1/status`). One empty and error style (`EmptyState`). The stale and service rules are unit tested. Checking each state live waits for the staging API.


- [x] **FE-14 · Price charts**
  - Needs: BE-24 (`GET /v1/markets/:symbol/prices`).
  - Do: a sparkline of the oracle price on each stock card in Markets, and a price chart with 1D, 1W and 1M in Trade, as on the Figma page "Design". Built with `components/ui/AreaChart`.
  - Done when: both charts show real oracle prices from the API on staging.
  - Note: added on 14 October 2026. The charts are in the Figma design but were left out of FE-10 and FE-11, and the API has no price history yet: `deviationHistory` in `/v1/markets/:symbol` only has hourly points since staging started. Done on 14 October 2026 after BE-24: each market card has a one-day sparkline, and the trade price card has a chart with 1D, 1W and 1M and the change over the range. Charts keep a minimum vertical range of 1%, so BIL, which barely moves, is not drawn as spikes. Checked on localhost against staging.
---

## M2. Short and Earn

- [~] **FE-20 · Short form**
  - Needs: FE-11, BE-20.
  - Do: inputs for collateral and the value of the borrowed stock; a summary as in Flow 3; a short explanation of how short works and that the sale proceeds are held as collateral; closing a short shows the leftover stock that comes back.
  - Done when: open, reduce and close of a short work on staging.
  - Note: built on 13 October 2026 (`fe/FE-20-22-m2-short-earn`): the Short tab of `/trade` (collateral, short size up to the market maximum, the Flow 3 summary, a plain explanation that the sale proceeds stay as collateral) and, on close, the stock that comes back. aBIL has no short tab (D-11). The API still answers short quotes with BAD_REQUEST (BE-20), which the form shows as is.

- [~] **FE-21 · Earn page**
  - Needs: BE-21, SC-23.
  - Do: the choice to lend USDC (to the vault) and stocks (to a market); interest, the share that is borrowed, the amount that can be withdrawn now; the lender risk disclosure before confirmation; lending and withdrawing call the vault and Morpho directly (D-07).
  - Done when: lending and withdrawing work for USDC and for one stock on staging.
  - Note: built on 13 October 2026: `/earn` lends USDC to the vault (ERC-4626 `deposit`, `withdraw`, `redeem`) and stock to its short market on Morpho (`supply`, `withdraw`), both direct calls (D-07), with an approval transaction first when needed. The user's deposits, wallet balances, allowances, totals and borrowed share are read straight from the vault and Morpho, so lending and withdrawing work without the service. APY, fee and earned interest come from `/v1/earn` and `/v1/earn/:address` (BE-21), and show a dash until then. The lender risk statement must be ticked before the first supply; the choice is kept per address in the browser.

- [~] **FE-22 · Market detail page**
  - Needs: BE-23.
  - Do: market depth (price impact per size), DEX-to-oracle deviation and its history, hard and soft limits with an explanation, interest history, the age of the oracle price.
  - Done when: all five markets show with numbers from the backend.
  - Note: built on 13 October 2026: `/markets/QQQ`, `/HOOD`, `/BIL` with the long and short market, limits with a plain explanation and the worst gap from `gaps.ts`, exchange vs oracle with its history, the lending market with a utilization ring, market depth by size and the borrow rate history. Data from `/v1/markets/:symbol` (BE-23); the price and session come from the oracle meanwhile.

---

## M3. Market-hours protection

- [~] **FE-30 · Protection and before close**
  - Needs: SC-30, BE-30.
  - Do: a protection toggle per market with an honest explanation (what it does, when, what it costs, what is not guaranteed); a countdown to the market close; the soft limit on the position bar moves when the pre-close window starts; a banner for positions above the limit with two buttons: add collateral and reduce the position.
  - Done when: switching protection on and off is recorded on chain; the display changes correctly in all four market-hours states.
  - Note: built on 13 October 2026 (`fe/FE-30-33-m3-protection`): a protection switch per market on each position and in Settings, read from `protectionEnabled` and changed with a direct `setProtection` call, with a sheet that says what it does, when, what it costs and what is not guaranteed; the countdown to the close from `/v1/session`; inside the pre-close window the header badge shows the countdown, the LTV ring shows the new soft mark and the old one faintly, and a banner per position above the limit offers add collateral and reduce. Waiting for the staging API (session) and SC-30 on mainnet to check it on chain.

- [~] **FE-31 · Alert settings**
  - Needs: BE-33.
  - Do: sign in with a wallet signature; choose the channel and the types of alerts.
  - Done when: the choices are saved and a test alert arrives.
  - Note: built on 13 October 2026: Settings signs in with a wallet signature (SIWE built with viem, `/v1/auth/nonce` and `/v1/auth/siwe`), then reads and saves `/v1/alerts`: email, the Telegram link status, before-close, an LTV threshold, protection, liquidation and deposit alerts. A test alert needs an endpoint that 03 does not have yet. Waiting for BE-33. On 14 October 2026, after BE-33: Telegram can be linked from Settings with the one-time bot link (`POST /v1/alerts/telegram`, "I pressed Start" refreshes the status) and unlinked (`DELETE`). Still needed for "Done when": the delivery keys (Q-30) and a test alert endpoint.

- [~] **FE-32 · Gap scenarios panel**
  - Needs: BE-34.
  - Do: in the pre-confirmation summary and on each position: what happens if the market opens with the worst five-year gap, and a slider to try other numbers.
  - Done when: the numbers match `packages/shared/math.ts`.
  - Note: built on 13 October 2026: the trade summary and every position show the gap scenarios from the service and a slider for any gap from −50% to +50%, computed with `ltvAfterGapWad` from `packages/shared/math.ts`, so the numbers match the shared formula by construction. On 14 October 2026: the trade gap card now shows the worst gap in five years from the quote beside round gaps of 10, 20 and 30% (shared formula), as in the Figma design, and says that a 1x position has no loan instead of asking for an amount.

- [~] **FE-33 · Explanation of auto-deleverage and liquidation**
  - Needs: BE-14.
  - Do: in the history, auto-deleverage and liquidation events are explained in plain sentences: what happened, at what price, what it cost, what is left.
  - Done when: both test events show with the correct explanation.
  - Note: built on 13 October 2026: every history item, including protection and liquidation, is one plain sentence with what happened, the amount, the price and the cost (`apps/web/lib/historyText.ts`, unit tested). For a liquidation the API does not yet give the collateral taken and the bonus separately (10-screens.md); the sentence uses the amounts it has. Checking both events live waits for the staging API.

---

## M4. Cross-chain deposits

- [~] **FE-40 · Deposit flow**
  - Needs: BE-40.
  - Do: choose the source chain and token; show the deposit address, QR code, the amount that will arrive, the estimated time and the expiry time; a status tracker; when funds arrive, guide the user straight to the transaction form; handle expiry and refunds.
  - Done when: a real deposit from another chain is completed from start to finish through the app.
  - Note: built on 13 October 2026 (`fe/FE-40-41-m4-deposits`): `/deposit` picks the origin chain and token from `/v1/deposit/tokens`, takes the amount, the refund address and whether to send MON, then shows the deposit address with a QR code, the memo, what arrives, the time and an expiry countdown, and follows `/v1/deposit/:id` through seen, processing and arrived, or refunded, failed or expired, with a button to Trade on arrival. Transfer ids are kept in the browser per address, since the API has no list yet (10-screens.md). Waiting for BE-40 to run a real deposit. On 14 October 2026, after BE-40 and D-40: with "send MON" on, the screen also shows the second transfer (`gasDeposit`: address, QR, memo, how much of the same token to send) and follows its status with the amount in MON. Still needed for "Done when": a real transfer, which waits on Dharu's test transfers and the hosted API. On 14 October 2026 against staging: `/v1/deposit/tokens` lists about 200 tokens; common chains and USDC now come first, and the address placeholder no longer assumes 0x.

- [~] **FE-41 · Withdraw flow**
  - Needs: BE-41.
  - Done when: a real withdrawal to another chain is completed through the app.
  - Note: built on 13 October 2026: the Withdraw tab takes the USDC amount, the destination chain and token and the recipient, gets `/v1/withdraw/quote`, sends USDC on Monad to the quoted address with a plain-sentence sheet first, and follows the status. Waiting for BE-41 to run a real withdrawal. On 14 October 2026: the destination hash of a withdrawal shows as text, since it is not always an EVM hash.

---

## M5. Hardening

- [~] **FE-50 · Compliance gates**
  - Needs: BE-52, X-11.
  - Do: a screen for restricted regions; acceptance of the terms and the risk disclosure on the first visit, with a wallet signature.
  - Done when: a user from a restricted region cannot reach the transaction forms; a new user cannot transact before accepting.
  - Note: built on 13 October 2026 (`fe/FE-50-55-m5-hardening`): `/v1/eligibility` is checked for the visitor; a blocked region sees a full screen on Trade and cannot supply or deposit, and is pointed to Positions, because closing, adding collateral and withdrawing are never gated. A new user signs the terms and the risk disclosure once (three boxes, then `personal_sign` of the text in 03 section 4, then `POST /v1/terms/accept`) before opening, supplying or depositing. Tested end to end for the blocked region. Waiting for BE-52 and the final terms (X-11). On 14 October 2026, after BE-52: the signed text now comes from `termsMessage` in `packages/shared` (the local copy is removed). Still needed: `TERMS_VERSION` and `BLOCKED_COUNTRIES` from X-10 and X-11, and the hosted API.

- [~] **FE-51 · Mobile, accessibility and speed**
  - Done when: all flows are comfortable on a phone screen; the app can be used with a keyboard; colors have enough contrast; the main page opens quickly on a slow connection.
  - Note: done on 13 October 2026 for phones and keyboards: a tab bar on phones, a skip link, visible focus rings, native controls, and secondary text raised to #8E8E93 so it passes WCAG AA (6.1:1 on the page, 5.5:1 on cards). End-to-end tests check that eight pages fit a phone screen; they found and fixed three overflows. Not measured yet: load time on a slow connection.

- [~] **FE-52 · End-to-end UI tests**
  - Needs: SC-14.
  - Do: Playwright tests against the local fork for all seven flows.
  - Done when: the tests run on GitHub Actions on every PR to `apps/web`.
  - Note: built on 13 October 2026: Playwright runs the production build against answers in the shared API shapes (sample data only in `apps/web/e2e`), on a desktop and a phone, in CI (`.github/workflows/web.yml`, job `e2e`). 23 tests pass: markets, a stale price, market detail, trade signed out, a blocked region, help, an unknown page, the tab bar and page width on a phone. Still open: the seven flows with a connected wallet against a local fork (needs a fork with the deployment, SC-14, and a test wallet).

- [~] **FE-53 · Help page**
  - Needs: X-11, SC-61.
  - Do: how the product works, an explanation of the risks, FAQ, how to revoke the Morpho authorization, the list of contract addresses, terms of use, privacy policy.
  - Done when: every term in the app has an explanation that can be opened from the place where the term appears.
  - Note: built on 13 October 2026: `/help` with how it works, the risks from the X-11 draft (marked as a draft under legal review), the words used in the app with anchors, questions and answers, how to revoke the router on Morpho without the app, and every contract address from `packages/shared` with explorer links. A ? next to the key words opens their explanation. Not linked yet, because they do not exist: terms of use, privacy policy, status page, audit report (X-11, SC-61 audit).

- [~] **FE-54 · Error reporting and usage metrics**
  - Do: reporting of app errors to the team; usage metrics that respect privacy (store no more than needed).
  - Done when: a test error reaches the team; the funnel from visit to first position can be seen.
  - Note: partly built on 13 October 2026: friendly error screens for a page, the whole app and an unknown address; Vercel Web Analytics without cookies, with five funnel steps from visit to first position and no amounts or addresses. Still open: sending app errors to the team needs an error service (blocker in PROGRESS).

- [x] **FE-55 · App language**
  - Do: all text goes through one message file; the app is English only (D-39).
  - Done when: no text is embedded in components.
  - Note: done on 13 October 2026: every text the app shows is in `apps/web/lib/i18n/en.ts` and read through `useT()`. A second language was built first and removed the same day when the team chose English only (D-39); adding one later means adding a file of the same shape.

---

## M6. Launch

- [ ] **FE-60 · App domain**
  - Needs: X-02.
  - Do: serve `apps/web` on the `app.` subdomain of the production domain (D-37); a preview image for links; `/` keeps opening Markets.
  - Done when: the production app runs on `app.<domain>` against the production contracts and backend.

- [~] **FE-62 · Landing site**
  - Needs: X-02, FE-60.
  - Status: in `main`: the hero (#225); the app chrome off the landing (#232); the reel of real app screens cut into scenes with their own cameras (#233, #240, #241); what Levra is, a 3D how it works and risks (#243); the device menu with 3D hover moves (#244, #245); the landing and the app on their own domains (#246, closes #234; 307 until checked live, then 308). Next (branch `fe/FE-62-landing-footer`): a plain footer with the wordmark across the page, Lenis smooth scroll, the app providers (Privy, wagmi, stream, region check) moved out of the landing, the navbar contrast probe only while scrolling, and the 3D how it works built when it comes near. The device menu keeps the liquid hover from #244 and #245; the later fluid update (local stash) is dropped. Left: the terms, privacy, status and audit links.
  - Do: the landing in `apps/web` at `/landing` on the root domain (D-122, was `apps/landing` in D-37): what Levra is in a few sentences, how it works, risks, links to the app, terms, privacy, status and audit; its own design, made after the app works; a second Vercel project.
  - Done when: the landing site runs on the root domain, links to `app.<domain>`, and passes the CI checks of `apps/web`.

- [ ] **FE-61 · Final check**
  - Do: go through every screen and every state one by one in production.
  - Done when: there is no dead button, unfinished page, placeholder text or sample number.

---

## B. Base (Stocks Maxxing)

Plan and reasons: [11-base-stocksmaxxing.md](../11-base-stocksmaxxing.md). Deadline for the submission: 12 December 2026, 23:59 UTC (moved from 5 December by the quest page; the internal plan of D-58 stays until the team changes it).

- [~] **FE-70 · Chain picker and chain in the URL**
  - Needs: SC-73 for the final shape; can start on Monad first.
  - Do: Privy and wagmi with Base and Monad; chain picker in the header; routes `/base/...` and `/monad/...`; balances per chain.
  - Done when: switching chain changes every page with no reload and no wrong-chain transaction is possible.
  - Note: built on 20 November 2026 (`fe/FE-70-b-multichain`): `/[chain]/...` routes with the old paths redirected to Monad, a chain registry in `apps/web/lib/chains.ts` that offers a chain only when its deployment file exists in `packages/shared`, prices and sessions read from each market's `ISessionOracle.snapshot`, chain scoped API calls as `/v1/:chainId/...` (Monad keeps the alias, D-60), the network picker with USDC per chain. Base and X Layer appear when `deployments.base.ts` and `deployments.xlayer.ts` exist (one import line in `lib/chains.ts`).
  - Note: 22 November 2026 (`fe/FE-80-g-live-chains`): Base and X Layer are on, from `@levra/shared/deployments/base` and `/xlayer`. The network picker reads `GET /v1/chains` and says when our service does not serve a chain yet; the eligibility check sends the chain (D-103). Left: the API on the VPS does not serve `/v1/chains` or `/v1/:chainId/...` yet.

- [ ] **FE-71 · Base markets page**
  - Needs: SC-70.
  - Do: Coinbase stocks with Chainlink price, session, feed frozen and halted states, share units through the multiplier.
  - Done when: real Base prices show next to Monad ones.
  - Note: 22 November 2026: Base markets list from the deployment, prices from each market's `snapshot()`, the halt notice from `haltReasons` and `tokenPaused`. Not done: share units through `uiMultiplierWad`.
  - Note: 24 November 2026 (`fe/FE-71-ui-multiplier`): stock amounts on trade, positions, history, the close sheet, short room and lending show share units through `Market.uiMultiplierWad` (raw x multiplier / 1e18, rounded down).

- [~] **FE-72 · Long, short and close on Base**
  - Needs: BE-72, SC-76.
  - Do: reuse the trade flow; Base specific notices (weekend frozen price, issuer can pause a token); the remaining short capacity per stock, since the seed caps it until Earn users add more (D-70); the geo block and risk disclosure before the first trade (D-73).
  - Done when: a real long and short on Base are opened and closed from the web app (checkpoint I-B1).

- [ ] **FE-73 · Earn on Base**
  - Needs: SC-76.
  - Do: lend stocks into the short markets and USDC into the long side vault.
  - Done when: a real supply and withdraw from the app.

- [~] **FE-74 · Base Account and sponsored gas**
  - Do: Base Account as a sign-in option through Privy, and a Base paymaster for the first actions (budget Q-34).
  - Done when: a new user opens a first position with no ETH.
  - Note: our own sign-in sheet on top of Privy is built (Base Account first, email with code, passkey, external wallet). Privy 3.48 takes no wallet list in `login()`, so Base Account opens Privy's wallet list with Base Account first; a direct Base Account login is not verified. The paymaster is not started (budget Q-34).

- [x] **FE-75 · Public stats page**
  - Needs: BE-79.
  - Do: wallets, open interest, volume, Earn supplied, per chain.
  - Done when: live numbers show from the API.
  - Note: done on 23 November 2026 (`fe/FE-75-stats`): `/[chain]/stats` reads `GET /v1/:chainId/stats` (BE-79, D-109) for the chain in the picker: wallets, open positions long and short, volume (24 hours, 7 days, all time), Earn supplied. Live answers checked for Monad, Base and X Layer.

- [~] **FE-76 · Shareable position card**
  - Do: image card for X after open or close (market, side, leverage, PnL in percent), with a link to the app.
  - Done when: a card is generated from a real position.
  - Note: built on 20 November 2026 (`fe/FE-88-d-flows`): a Share button on every position draws a 1200×630 picture in the browser (stock, side, chain, price move since entry in the trade's favour, entry, now, P&L in dollars) and links to an X post. PnL in percent waits for a shared formula (blocker for Dharu).
  - Note (23 November 2026, Dharu): unblocked by BE-101. Open positions carry `Position.pnlBps`; for other cases use `pnlBps(pnl, invested)` from `@levra/shared/math`.
  - Note: 23 November 2026 (`fe/FE-76-pnl-percent`): the position card and the share picture show PnL as dollars and percent of the margin put in (`Position.pnlBps`, BE-101); without it only dollars.

- [~] **FE-77 · Agent entry in the app**
  - Needs: BE-77.
  - Do: link and short guide to the Bankr and Telegram agent; show prepared transactions from the agent for signing.
  - Done when: a close prepared in chat is signed in the app.
  - Note (24 November 2026, Dharu): BE-77 is built, waiting for your review of "Prepared actions for AI agents" in 03. The page is `/prepared/:id`: `GET /v1/prepared/:id` (schemas in `@levra/shared/api`, `preparedResponse`), check the connected wallet is `user` and the chain is `chainId`, then quote `request` again with `POST /v1/:chainId/quote/<kind>` and sign as usual. 404 means unknown, 409 `QUOTE_EXPIRED` means ask the agent again. Show that an agent prepared it. MCP address for the guide: `https://api.levra.finance/mcp` once deployed.
  - Note: built on 24 November 2026 (`fe/FE-77-prepared`): `/prepared/:id` loads the action, shows the agent's summary, the chain and the expiry, checks the signed in wallet is `user`, and opens the usual trade or manage screen filled with the request (`?agent=`), which quotes it again and shows "Prepared by your agent". 404 and `QUOTE_EXPIRED` have their own messages. The 03 section reads fine from the web side. Left: the link and short guide to the Bankr and Telegram agent (needs the MCP address live), and a close prepared in chat signed for real.
  - Note: 2 December 2026 (`fe/FE-77-agent-guide`): Help has an "AI agents" section with the MCP address (answers live) and the Telegram commands. Bankr is left out until its skill is accepted (#884). Left: a Bankr line after that, and a close prepared in chat signed for real.


---

## X. X Layer (TapeOut Accelerate)

Plan and reasons: [12-xlayer-tapeout.md](../12-xlayer-tapeout.md). Deadline for the submission: 7 December 2026, 23:59 UTC.

- [ ] **FE-80 · X Layer in the app**
  - Needs: FE-70, SC-80.
  - Do: X Layer in the chain picker and routes (`/xlayer/...`); markets, trade, positions and Earn for the stocks in D-68; OKX Wallet works as an external wallet through Privy; the same short capacity, weekend frozen price (Friday 20:00 to Sunday 20:00 ET), issuer pause notice, geo block and risk disclosure as on Base (D-69, D-70, D-73).
  - Done when: a real long and short on X Layer are opened and closed from the app (checkpoint I-X1).
  - Note: 22 November 2026: X Layer is in the picker and routes; Earn has no USDC vault there (the app hides it). Waits for the API on the VPS and a real long and short.

- [ ] **FE-81 · Verified PnL on the share card and leaderboard**
  - Needs: BE-84, FE-76.
  - Do: the share card and leaderboard show "verified onchain" with a link to the TapeSend proof, checked in the browser against the chain.
  - Done when: a real proof is shown and checked.
  - Note (24 November 2026, D-113): TapeSend receipts are private, so the public "verified onchain" link is dropped. The share card links the close transaction instead; the receipt stays in the user's wallet.
  - Note: 24 November 2026 (`fe/FE-81-share-close`): every closed trade in History has a Share button; the picture leads with the realized PnL, shows the exit price and day, and the X post links the close transaction on the block explorer. The leaderboard is not built.

- [~] **FE-99 · Private trade receipts (TapeSend)**
  - Needs: BE-84.
  - Do: a "Receipts" view for the signed-in wallet. Turning it on asks the wallet to sign `receiptKeyText` once (EOA only; say so for a smart wallet), derives the key with `deriveReceiptKey` in the browser and sends only the public key with `PUT /v1/receipts/key`. The view lists `GET /v1/receipts`, opens each payload with `openReceipt` and the key (a new device signs again; the server never stores a secret) and shows subject, body and the close transaction. A switch turns receipts off (`DELETE`). The functions are in `packages/tapeout/src/tapesend.ts` and `receipts.ts` (no Node APIs: `@noble`, viem and `@levra/shared` only). Shapes and the text in 03 (D-116).
  - Done when: a receipt from a real close on X Layer is opened and shown in the app.
  - Note: 2 December 2026 (`fe/FE-99-receipts`): a Receipts card in Settings. Turning it on asks for two signatures and refuses a wallet whose keys differ (Wangsit's review note); opening asks for one and checks the registered key. The secret key stays in the page's memory. The app asks for the key signature only on `app.levra.finance`, as the signed text says. Alerts and receipts share one sign-in. Tested with unit tests and, once, in a browser with a throwaway key and a mocked API (on, open on a second device, off, refused session, other host, phone width). Not tested with a real wallet, the live API or a real receipt. Left: a receipt from a real close on X Layer ("Done when").

- [~] **FE-82 · DeWEB mirror**
  - Needs: BE-82.
  - Do: publish the stats page and a light landing page on X Layer DeWEB. Required since D-66.
  - Done when: the page loads from DeWEB and its address is in 05. If the tools cannot export it, raise it to the team the same day.
  - Note (24 November 2026, D-113): the page on DeWEB is the "close without Levra" guide from `docs/public/contracts.md` (revoke, repay, withdraw collateral on Morpho), linked from the app footer and the help page. The stats page can follow.
  - Note: built on 24 November 2026 (`fe/FE-82-exit-page`): `/exit` is one static HTML file (no script, nothing loaded from our servers) built from `packages/shared` at build time: per chain the Morpho, USDC and router addresses, how to revoke, remove the allowance and close with `repay` and `withdrawCollateral`, and the market IDs. Linked from the footer and the help page. Left: upload `/exit` to X Layer DeWEB (needs the team's DeWEB access) and put its address in 05; then point the links at it.

- [~] **FE-83 · Show the risk circuit**
  - Needs: BE-83.
  - Do: on the position page, show health and liquidation price with a "checked by TapeOut circuit" mark and a link to the circuit.
  - Done when: it shows for a real X Layer position.
  - Note (24 November 2026, D-113): also in the long and short confirmation: a weekend gap check line ("after a Monday gap like the worst one, this position stays healthy / would be liquidated") with the "checked by TapeOut circuit" mark, and the market session shown from the clock circuit on X Layer.
  - Note: 24 November 2026 (`fe/FE-83-gap-check`): the long and short confirmation ends with the weekend gap check from the quote's worst historical gap (stays open, or would be liquidated). Left: the "checked by TapeOut circuit" mark and the session from the clock circuit need the taped out risk and clock circuits on X Layer mainnet (BE-82 paused until its key is funded) and their addresses in `packages/shared`.
  - Note (26 November 2026, from Dharu, BE-83 and BE-86): the API side is proposed in 03 "TapeOut circuit answers on X Layer" (D-117): `Position.circuit`, `preview.circuitGapCheck` in open quotes and `SessionInfo.clock`, on `/v1/196/...` only. Show the mark only when the field is not null and `matches` is true; link to the processor and `circuitId`. Please review the 03 section before the PR merges.
  - Note: 2 December 2026 (`fe/FE-83-circuit-mark`): the mark shows on positions, under the gap check in the open confirmation, and on the Markets clock, whose session on X Layer now comes from the clock circuit while it agrees with the calendar and is at most 3 minutes old (initial proposal). A differing answer says so and never gets the mark. The gap mark shows only for the same move and the same result as the line above it. Each mark links to the processor on the explorer. The clock is checked in Chrome with live data; the position and the confirmation marks are not. Left: a real X Layer position ("Done when").

- [~] **FE-94 · USDC in and out through CCTP**
  - Needs: BE-85 (built, 24 November 2026).
  - Do: on each chain's deposit page, pick the source chain from `/v1/:chainId/bridge/chains` and the amount; get the plan from `bridge/deposit`; switch the wallet to `fromChainId`; send `approve` only when the USDC allowance for `approve.spender` is below `amountRaw`, then `burn`; poll `/v1/bridge/status` with the burn hash until `COMPLETE`, and show `minReceivedRaw`, the fee and the time. The same for withdrawals with `bridge/withdraw`. On `FAILED`, offer to send `manualMint` on the destination chain. Shapes in 03 "Deposits and withdrawals through CCTP".
  - Done when: a real deposit from Base into X Layer is made from the app (BE-85 "Done when").
  - Note: built on 24 November 2026 (`fe/FE-94-cctp`): the deposit page has a USDC (Circle) method on every chain (Monad keeps "Other tokens" through 1Click). Pick the network, amount (at least 1 USDC, balance shown), review the plan (least received, most fee, time), then the wallet switches, approves only when the allowance is short, burns, and the page polls the status until it arrives; on `FAILED` it offers `manualMint`. The wallet knows the 15 CCTP chains viem has. Left: `bridge/deposit` and `bridge/withdraw` on the VPS answer 500 `INTERNAL` (checked 24 November), then a real Base to X Layer deposit.
  - Note: 2 December 2026: the live API returns plans again for Base to X Layer, X Layer to Base and Monad to Base deposits, and for an X Layer to Base withdrawal. Nothing was sent. Left: a real Base to X Layer deposit.

---

## R. Redesign (Pencil design, 20 November 2026)

The design lives in a Pencil file kept by Nabil (`levra.pen`), with dark and light themes, desktop and mobile screens, a states board and the Levra icon set. Copy is plain language: no protocol terms on screen (LTV is "debt ratio", soft limit is "borrow limit", oracle price is "price").

- [~] **FE-84 · Design system v2 and light mode**
  - Do: color tokens with a dark and a light theme, the `lime-text`, `lilac-text` and `on-signal` tokens, a theme switch (system by default, saved per browser), base components updated to the Pencil design.
  - Done when: every page renders in both themes with no color outside the tokens, and the switch remembers the choice.

- [~] **FE-85 · Levra icon set**
  - Do: the twelve Levra icons (long, short, leverage, lend, weekend guard, price paused, Monday gap, borrow limit, liquidation, debt ratio, verified, any network) as one React icon component on a 24 px grid. Common actions keep Lucide style icons.
  - Done when: the product icons on every page come from the set.

- [~] **FE-86 · Plain language copy**
  - Do: rewrite every UI string in `lib/i18n/en.ts` to short user language, without protocol terms, keeping every fact required in 01 ("What must always be shown").
  - Done when: no screen shows LTV, oracle, soft limit, router or Morpho as a label, and the required facts still show.

- [~] **FE-87 · Mobile layout**
  - Do: top bar and bottom tab bar under 768 px, bottom sheets for the network picker and the trade confirmation.
  - Done when: every flow works at 390 px wide with no horizontal scroll.

- [~] **FE-88 · Every app state**
  - Do: build the states board: market status pills, position health levels, trade notices from the quote `warnings`, transaction results from the contract and API errors, app errors (region, terms, wrong network, offline, rate limit), empty and loading states.
  - Done when: each warning code, contract error and API error code in 03 maps to a designed state, with a unit test for the mapping.

- [x] **FE-89 · Motion**
  - Do: short, calm transitions (sheets, number changes, tab changes) that respect reduced motion.
  - Done when: no animation blocks input or runs longer than 300 ms, and reduced motion turns them off.
  - Note: done on 20 November 2026 (`fe/FE-89-e-motion`): pages ease in (220 ms), money values fade when they change (250 ms), sheets slide in; an end-to-end test checks that reduced motion turns them off.

- [x] **FE-90 · Next.js security upgrade**
  - Do: move off Next.js 16.4.0, which the build flags for known security issues, and patch vulnerable packages under the web app.
  - Done when: the build shows no security warning, and typecheck, lint, unit and end-to-end tests pass.
  - Note: done on 20 November 2026 (`fe/FE-90-next-security`): Next.js and eslint-config-next 16.4.6. The root `pnpm.overrides` for ws 8, follow-redirects 1 and zod 4 moved to their own PR (`ci/FE-90-dep-overrides`) because they touch every workspace; Dharu reviews them. Still open (need a major jump in Privy's dependencies): uuid 9, decode-uri-component 0.2 and zod 3.

- [x] **FE-91 · Halted markets and markets without a price**
  - Do: show `Market.haltReasons` and `tokenPaused` as a blocking notice and stop opening (BE-75); when `oraclePriceE8` is `"0"` show "No price", keep the position out of the numbers and offer only add, repay and a full close (D-100).
  - Done when: both states have unit and end-to-end tests.
  - Note: done on 22 November 2026 (`fe/FE-80-g-live-chains`).

- [x] **FE-92 · Router upgrade (SC-87)**
  - Do: when a deployment lists `previousRouters`, ask users who had protection on an old router to turn it on again, and offer to remove an old router's Morpho access. Access to the new router comes from the quote requirements as before.
  - Done when: the state is read for every old router and has a unit test.
  - Note: done on 22 November 2026 (`fe/FE-80-g-live-chains`).

- [~] **FE-93 · Builder Code on the Base transactions the web app builds**
  - Needs: BE-74.
  - Do: append Levra's Builder Code to every Base transaction the web app builds itself (Earn deposit, withdraw and supply, approvals, `setAuthorization`) with `withBuilderCode(chainId, data)` from `@levra/shared/api` (D-108). Send the API's `tx.data` unchanged: it already carries the code.
  - Done when: a unit test shows the suffix on a Base Earn transaction and none on Monad, and a real Base transaction shows the code on the Base Dashboard (dashboard.base.org). Levra's code (`bc_1w63m4n4`) is already in `builderCodes[8453]`, so use `withBuilderCode` and do not retype it.
  - Note: built on 23 November 2026 (`fe/FE-93-builder-code`): every approval and direct call in `useTxFlow` sends `dataSuffix` from `withBuilderCode`; API transactions go out unchanged. Left: a real Base transaction checked on the Base Dashboard.

- [x] **FE-95 · Local development against the live API**
  - Do: a dev server proxy so `localhost` reaches the API, which allows only the app's origin (CORS).
  - Done when: the dev server shows live data with `NEXT_PUBLIC_API_URL=http://localhost:3000/api-proxy` and `API_PROXY_TARGET` set, and production builds ignore the proxy.
  - Note: done on 23 November 2026 (`fe/FE-95-dev-api-proxy`, PR #152). Sign-in with wallet (SIWE) for alerts still names the app's host, so it is tested on a preview or `app.levra.finance`.

- [x] **FE-96 · Market clock session from the calendar when the price is stale**
  - Do: when every market's oracle is stale, take the clock label from the exchange calendar (`calendar.ts`) and say the price is paused (blocker from Wangsit, 24 November 2026).
  - Done when: the label follows the calendar on a stale chain, with unit tests for weekdays, the weekend and Thanksgiving.
  - Note: done on 24 November 2026 (`fe/FE-96-clock-label`).

- [x] **FE-97 · Fixes from the Chrome audit of 24 November**
  - Do: status banners per chain (Base and X Layer showed Monad's stale prices), the `--color-base` token that turned every `text-base` blue, and a label that did not fit on Earn cards.
  - Done when: each chain shows only its own price and service state, with unit tests.
  - Note: done on 24 November 2026 (`fe/FE-97-audit-fixes`).

- [x] **FE-101 · Fixes from the Chrome audit of 2 December**
  - Do: the gap texts for shorts said the price opens lower or showed a "drop" (trade card, quote details, positions, market detail), and the Earn icons dropped the first letter of Base tokens (METAc showed E).
  - Done when: each side names its own direction, and each Earn icon matches its stock on every chain, with a unit test for the token lookup.
  - Note: done on 2 December 2026 (`fe/FE-77-agent-guide`). The Earn icons on Base and the trade card are checked in Chrome. The other three texts use the same two-sided labels and need a quote, a position or the short tab to be seen.

- [x] **FE-100 · Sign-in fixes**
  - Do: fix the sign-in blocker of 29 November 2026. Count a wallet as signed in only with a Privy session; create the wallet after an email or passkey login; offer a way on when the user is signed in without a wallet; keep the header from switching chains during a CCTP transfer; keep the alerts session with its own wallet and offer a new sign-in when the API refuses it.
  - Done when: the header and the pages agree for a connected wallet without a session, checked in Chrome, with unit tests for the wallet step and the chain hold.
  - Note: done on 2 December 2026 (`fe/FE-100-sign-in`). The mismatch was reproduced and checked as fixed in Chrome. Not tested with a real login: wallet creation after an email login, a real alerts sign-in and a real CCTP transfer. Sign-up with a passkey is off in the Privy dashboard, so the passkey option now says it needs an account that already has one.

- [x] **FE-98 · Rabby and other browser wallets in the sign-in list**
  - Do: add `rabby_wallet` and `detected_ethereum_wallets` to Privy's `walletList`, so Rabby and any other installed browser wallet show up.
  - Done when: Rabby appears in the Privy sign-in list in a browser that has it.
  - Note: done on 25 November 2026 (`fe/FE-98-rabby`).

## M. Monad on Chainlink (D-121)

Move Monad from Anchored to Chainlink's xStocks feeds. SC-90, BE-103 and FE-102 run in parallel after the X Layer submission (7 December 2026). Facts: 05, "Monad: Chainlink xStocks feeds". Limits: 04, "Monad limits on Chainlink".

- [~] **FE-102 · Monad on Chainlink in the app**
  - Status: part 1 merged (#228). Part 2 merged (#247, 7 December 2026): Help on Monad names Chainlink's xStocks feeds, and Anchored only for the old close-only markets; `priceSource` is chainlink on every chain. The clock needed no change: since part 1 it reads only open markets, which on Monad are now the Chainlink ones (checked: `snapshot()` on the QQQ oracle returns REGULAR and the rows show Open). Left: close a real position on an old Anchored market from the app (needs a wallet).
  - Needs: D-121. BE-103 for the API answers (the markets, prices and sessions come from the API). BE-104: `Market.closeOnly` marks the old Anchored markets (QQQ, HOOD, BIL); hide them from the markets to open and keep them on the positions screen. The Chainlink markets appear in `/v1/143/markets` once the timelock batch runs (from 4 December 2026 08:50 UTC); until then the API lists only the five close-only Anchored markets. The price charts of QQQ, NVDA, SPY and TSLA already read the Chainlink feeds; HOOD's chart stays flat (Anchored stopped on 19 November).
  - Do: Monad shows the new wrapped xStocks markets (icons, names, labels); the market clock on Monad uses the Chainlink session as on Base and X Layer (replaces the FE-96 workaround); the old Anchored markets show as close only; copy, Help and the risk disclosure draft no longer say Anchored prices Monad, except where they explain the old markets.
  - Done when: `/monad/markets` shows the new markets, an open position on an old market can still be closed from the app, and no screen calls Anchored the Monad price source.

## T. Token deposits through Relay (D-124)

Replaces the Across flow of D-120, which was never built: no Across key came. Shapes: 03, "Deposits of other tokens through Relay". BE-106 (Dharu) has the routes; they are off until the Relay key is set on the API.

- [ ] **FE-103 · Deposit other tokens through Relay**
  - Needs: BE-106 merged; review of the 03 section (proposal by Dharu, 7 December 2026).
  - Do: on the deposit page of every chain, show "Other tokens" when `tokenDeposit` in `GET /v1/:chainId/bridge/chains` is not null, with its `fromChainIds` as the networks; while it is null keep today's choices (1Click on Monad). Pick network, token and amount; `POST /v1/:chainId/bridge/token/deposit`; show `expectedReceivedRaw` and `minReceivedRaw` in USDC and ask again after `expiresAt`. Switch the wallet to `fromChainId`, send `approveReset` only when the allowance for `approve.spender` is above zero, then `approve` (always, for a token), then `deposit` with `valueRaw`. Before signing, check that `approve.spender` and `deposit.to` equal `relayDepository.address` from `packages/shared`. Poll `GET /v1/bridge/token/status?requestId=` until `terminal`; on `refund` say the tokens went back to the wallet on the other chain.
  - Done when: a real deposit of a token from another chain arrives as USDC through the app, and the 1Click choice is gone on Monad (BE-76 retires its routes after).
