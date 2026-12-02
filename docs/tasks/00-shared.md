# Shared tasks (all three)

Work that does not belong to one area: repo setup, decisions, non-engineering work, and the integration checkpoints that close each milestone.

Marking: `- [ ]` not started, `- [~]` in progress, `- [x]` done. Every task has one driver. The driver makes sure it gets done, even when all three contribute. Drivers below are a starting split and can be swapped by agreement.

---

## M0. Foundation

- [x] **X-01 · Monorepo and repo rules** (driver: Wangsit)
  - Do: create the repo with the layout in 02; pnpm workspaces and Turborepo; `CODEOWNERS` per 06; branch protection on `main`; PR template; MIT license file.
  - Done when: all three have cloned it, a PR to `main` requires passing CI, and GitHub requests review from the right owner automatically.
  - Note: done so far: private repo `wngstnr-code/levra`, pnpm workspaces, Turborepo, PR template, MIT license, `CODEOWNERS`. Dharu has joined. Still to do: Nabil accepts the invitation, branch protection on `main`, and a required CI check once CI exists.
  - Note: closed on 2 December 2026. Rulesets on `main`: "main: CI must pass" (`Contracts`, `Packages`, `Static analysis` required on every PR; the three of us may bypass, for docs-only pushes) and "main: no force push or deletion" (no bypass). CODEOWNERS requests the owner's review automatically. Described in 06, "Branches and PRs".

- [x] **X-02 · Product name and domain** (driver: Nabil)
  - Do: agree on a name; check the domain and social handles; answer Q-01.
  - Done when: the name is recorded in 09 and the domain is registered.
  - Note: the name is decided, Levra (D-15). A DNS check found `levra.com`, `.io`, `.xyz` and `.app` in use and no name servers for `levra.fi`, `levra.finance` and `levra.markets` (Q-25). Still to do: pick and register a domain, social handles, and the check against Levva.
  - Note (20 November 2026): `levra.finance` registered at Hostinger (D-96), expires 20 November 2027, transfer lock on. Name servers moved to Cloudflare (`clarissa.ns.cloudflare.com`, `nolan.ns.cloudflare.com`); verified on 20 November 2026 on all six `.finance` registry servers and on 1.1.1.1 and 8.8.8.8. No DNS records yet. Social handles are still open.

- [~] **X-03 · Wallets, funds and multisig** (driver: Wangsit)
  - Do: one development wallet per person with a little MON and USDC; a team treasury; a multisig on Monad with all three as signers.
  - Done when: each person has sent one real transaction on Monad mainnet, and the multisig address is in 05.
  - Note: Wangsit's deployer wallet has sent real transactions. Safe supports Monad mainnet (verified on 13 October 2026: its configuration service lists chain 143 with a transaction service), so the multisig can be created at app.safe.global. Still to do: wallet addresses from Dharu and Nabil, then a 2 of 3 Safe, then the handover (SC-55).
  - Note: on 20 November 2026 the team Safe `0x5e40f4Be2dEF4900Aa7BBe0eb8B7ba733c1Cf069` (2 of 3, Wangsit, Dharu, Nabil) was created and activated with the same address on Base, X Layer and Monad, verified on chain (05). A first transaction signed by Wangsit and Nabil ran on Base (`0x49ce3bef...6926`). Dharu signed the first X Layer transaction (`0x00415502...78f2`), so all three keys work. Next it becomes `FEE_RECIPIENT` for the Base and X Layer deployments and the target of the SC-55 handover.

- [x] **X-04 · Interface freeze** (driver: Dharu)
  - Needs: SC-03, BE-02, FE-04.
  - Do: one session where all three walk through 03 together, screen by screen and flow by flow, and check that nothing a screen or a service needs is missing.
  - Done when: the status table in 03 says "frozen" for contracts and API, and the date is in the daily log.
  - Note: both sides were agreed in a joint session on 13 October 2026 and frozen by merging PR 1 and PR 2. Later additions follow the interface change process in 06.

---

## Integration checkpoints

A milestone is not finished until its checkpoint passes. Someone who did not write the part runs the flow on mainnet with real money, then records transaction hashes and anything odd in PROGRESS.md.

- [ ] **I-0 · Foundation (closes M0)**
  - Done when: the repo builds for all three; ABIs and API schemas are frozen (X-04); every spike (SC-02, SC-04, SC-05, SC-06, BE-04, BE-05, BE-06) has its result written in the docs; the oracle logger (BE-03) is running. BE-03 needs a full week, so it may finish during M1.

- [ ] **I-1 · Long works for real (closes M1)**
  - Run by: Dharu or Nabil, not Wangsit.
  - Done when: through the staging app on mainnet, a $20 long on aQQQ is opened in one confirmation, collateral is added, the position is reduced, then fully closed. Every number on screen matches the block explorer. The Positions page updates within seconds.

- [ ] **I-2 · Short and Earn work for real (closes M2)**
  - Run by: Wangsit or Dharu, not Nabil.
  - Done when: a short on aQQQ is opened and closed; USDC is lent to the vault and withdrawn; aQQQ is lent to the short market and withdrawn; all five markets show correct numbers; one long on aHOOD and one on aBIL are opened and closed.

- [ ] **I-3 · Protection works through a real close (closes M3)**
  - Run by: all three, on a real Friday.
  - Done when: a test position with protection on, sitting above the closed soft limit, is auto-deleveraged before the market closes; a test position with protection off receives the three alerts and is not touched; the soft limit on screen changes at the pre-close window; on the local fork, the liquidator bot closes a position made unhealthy.

- [ ] **I-4 · A newcomer from another chain (closes M4)**
  - Run by: someone with a fresh wallet that holds no MON.
  - Done when: funds sent from two different chains arrive as USDC on Monad, the first position is opened without getting MON from anywhere else, and a withdrawal back to another chain completes.

- [ ] **I-5 · Hardened (closes M5)**
  - Done when: audit findings rated high and medium are fixed and rechecked; every monitoring alert has been triggered once on purpose; the incident runbook has been drilled once; the compliance gates block a restricted region and an unsigned user.

- [ ] **I-6 · Production (closes M6)**
  - Done when: one full round (deposit, long, short, Earn, close, withdraw) runs on the production deployment; a person outside the team completes Flows 1 to 5 without help; every line in "Public launch gates" in 08 is ticked.

---

## Non-engineering work

Without these the product can be built but cannot be opened to the public.

- [ ] **X-10 · Legal counsel** (driver: Wangsit, due by M5, start in M2)
  - Do: find counsel who knows tokenized securities and DeFi; get a written view on margin lending and shorting of tokenized stocks, on geo-blocking, and on what the web app may and may not do.
  - Done when: Q-06 has a written answer in 09.

- [~] **X-11 · Terms of use, privacy policy, risk disclosure** (driver: Nabil, due by M5)
  - Needs: X-10.
  - Do: write the three texts. The risk disclosure must cover every item listed in 08.
  - Done when: the texts are reviewed by counsel and ready for FE-50 and FE-53.
  - Note: a first draft of the risk disclosure is in `docs/drafts/risk-disclosure.md`. Not reviewed by counsel. Terms of use and privacy policy are not started.

- [x] **X-12 · Talk to Anchored** (driver: Wangsit, start in M0)
  - Do: ask in writing: may their tokens be used as collateral and lent in Morpho markets; can the Morpho or router address be denylisted; what happens to dividends for tokens held by Morpho; how short borrowers are treated on dividend dates; how to become a partner so large liquidations can be redeemed instead of sold on a thin exchange.
  - Done when: Q-04 and Q-05 are answered in 09, or Anchored has declined to answer and that is recorded.
  - Note: the message is drafted in `docs/outreach/anchored-questions.md` and now mentions the staging deployment. Not sent yet: it needs the sender's name and contact, and the recipient.
  - Note: closed on 2 December 2026 without contact, by Wangsit's decision: Levra no longer uses Anchored for new positions (D-121), so Q-04 and Q-05 are not needed for Anchored. The old Anchored markets stay for closes only. The same questions for xStocks go to X-36.

- [ ] **X-13 · Auditor** (driver: Wangsit, start in M3)
  - Do: collect quotes and dates from at least two audit firms; decide where the money comes from.
  - Done when: Q-12 is answered and a start date is booked.

- [ ] **X-14 · Treasury and seed funds** (driver: Wangsit, due by M2)
  - Do: decide how much team money seeds each market and the vault, and whether any goes into exchange liquidity. Answer Q-21.
  - Done when: amounts are recorded in 09 and the funds are in the multisig.

- [ ] **X-15 · Be visible where lenders look** (driver: Dharu, due by M6)
  - Do: get the markets and the USDC vault listed in the Morpho app and in the data sites lenders use; check what each one requires.
  - Done when: the vault can be found from outside our own app.

- [ ] **X-16 · Hackathon submission package** (driver: Nabil)
  - Do: confirm the rules on the official page; choose bounties (Q-13); root README with what it is, how to run it, contract addresses, real transaction hashes and the AI tool disclosure; demo video of at most 3 minutes showing real Monad transactions; submit to Track 01.
  - Done when: the submission is confirmed received.

- [ ] **X-17 · First users** (driver: Dharu, start in M2)
  - Do: list current holders of aQQQ and aHOOD and the market makers on their pools from chain data; contact them one by one with the lending offer.
  - Done when: at least five outside addresses have lent or borrowed, or the reasons they declined are written down.

- [ ] **X-18 · xStocks** (driver: Dharu, after M6)
  - Do: follow the xStocks launch on Monad; check each stock against "Requirements for adding a new stock" in 04; decide which oracle serves them. Answer Q-20.
  - Done when: the first xStocks market is live, or the blocker is recorded.

- [ ] **X-19 · Support channel** (driver: Nabil, due by M6)
  - Do: one public place for questions and one private channel for security reports.
  - Done when: both are linked from the Help page.

- [ ] **X-20 · Legal entity** (driver: Wangsit, due by M6)
  - Needs: X-10.
  - Do: decide the form and place of the entity that operates the web app and holds the fee recipient.
  - Done when: the decision is recorded in 09.

- [x] **X-21 · Pitch video** (driver: Wangsit)
  - Needs: X-16 for where it is uploaded.
  - Do: a one minute pitch to camera, edited for the submission: cut dead air, 1920x1080, clean audio at -14 LUFS, burned-in captions, keyword callouts, an end card with the app and repo links. On-screen claims are checked against 05 and PROGRESS.md first.
  - Done when: the video is uploaded with the submission.
  - Note: edited on 14 October 2026. Chosen version: the launch style cut (the speaker in a card, motion graphics that follow the words, a quiet soundtrack), 67.2 s, 1920x1080, H.264 and AAC, -14.1 LUFS. Every claim shown as text was checked against 05 and the transaction table. The recording, the edit scripts and the rendered files are in `pitch-video/` on Wangsit's machine. That folder is git-ignored on purpose, so none of it is in the repo. Still to do: upload it with the submission.
  - Note: closed on 2 December 2026: the demo video was uploaded with the Metropolis submission (14 October 2026). Videos for the Base and X Layer submissions belong to X-34 and X-37.

---

## B. Base (Stocks Maxxing)

Plan and reasons: [11-base-stocksmaxxing.md](../11-base-stocksmaxxing.md). Deadline for the submission: 12 December 2026, 23:59 UTC (moved from 5 December by the quest page; the internal plan of D-58 stays until the team changes it).

- [ ] **X-30 · Build in public** (driver: Nabil)
  - Do: one X post a day from the team account, taken from the PROGRESS daily log, with screenshots and real hashes, tagging @buildonbase.
  - Done when: a post for every working day until submission.

- [ ] **X-31 · Seed funds for Base** (driver: Wangsit)
  - Do: agree the amount of USDC and of each stock the team puts into the short markets and the vault (initial proposal), and buy the stocks.
  - Note: amount agreed on 19 November 2026 (D-70): about $100 of each listed stock plus $200 USDC, about $700. Still to do: buy them.
  - Done when: the funds are in the team wallet and the amount is in 09.

- [ ] **X-32 · Partners** (driver: Dharu)
  - Do: join the Telegram groups of Bankr and the other partners, show the idea, ask about the build in public award and traction rules (Q-33).
  - Done when: answers recorded in 09.

- [x] **X-33 · Public repo** (driver: Wangsit)
  - Do: secrets scan of the whole history, then make the repo public or publish a public mirror (Q-32). Tag `pre-base` on the last `main` commit before this work.
  - Done when: the public link works and the tag exists.
  - Note (21 November 2026): the repo was public from D-63 and is private again during development (D-98). Make it public again, or publish the mirror, before 5 December; the `pre-base` tag is still to check. Before that, update the root README: it still names the Railway API, Aurora Intents and Monad only.
  - Done 26 November 2026: gitleaks found no secrets in the history, the repo is public again (https://github.com/wngstnr-code/levra), and the root README is rewritten for the three chains. Tag `pre-base` is on `eafb1d0` (merge of #81, 18 November 2026), the last `main` commit before the Base work began with #82 on 19 November.

- [ ] **X-34 · Stocks Maxxing submission** (driver: Nabil)
  - Needs: I-B1.
  - Do: fill the Stocks Maxxing application form first (it is the registration, not the submission: project, stage, track, partners, demo URL); then the demo video with real Base transactions (D-65), the X post tagging @buildonbase, the submission form for Programmable Stock Markets (D-61), the list of what was built in the quest period, root README updated (Base addresses, hashes; the AI tool disclosure stays team written).
  - Done when: the submission is confirmed received before 12 December 2026, 23:59 UTC.


---

## X. X Layer (TapeOut Accelerate)

Plan and reasons: [12-xlayer-tapeout.md](../12-xlayer-tapeout.md). Deadline for the submission: 7 December 2026, 23:59 UTC.

- [ ] **X-35 · Seed funds for X Layer** (driver: Wangsit)
  - Do: agree the amount of USDC and each wrapped xStock for the short markets and the vault (initial proposal), and buy them.
  - Note: amount agreed on 19 November 2026 (D-70): about $100 of each stock in D-68 plus $200 USDC, about $600. Still to do: buy them.
  - Done when: funds in the team wallet and the amount in 09.

- [ ] **X-36 · TapeOut and X Layer contacts** (driver: Dharu)
  - Do: join TapeOut and X Layer builder channels, ask about the feed vendor (Q-37), Demo Day and how ecosystem use is judged.
  - Done when: answers recorded in 09.

- [ ] **X-37 · TapeOut Accelerate submission** (driver: Nabil)
  - Needs: I-X1.
  - Do: video of at most 3 minutes (problem, features, users and business model, TapeOut use), the description the page asks for, X Layer and TapeOut addresses, access link, list of work done during the event, Google Form.
  - Done when: submitted before 7 December 2026, 23:59 UTC.
