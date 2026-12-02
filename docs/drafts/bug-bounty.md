# Bug bounty program (draft)

Status: draft for task SC-56, scope updated on 2 December 2026 (three chains, D-121). Not published. Reward amounts and the reporting channel are not decided (Q-29). The legal wording has not been reviewed by counsel (X-10).

## Purpose

Levra's router holds an authorization from every user on Morpho. A flaw in it could reach many positions at once. We pay people who find such a flaw and tell us privately before anyone can use it.

## In scope

The contracts in the deployment files of all three chains, with their source in [`contracts/src`](../../contracts/src) and the scripts that configure them in [`contracts/script`](../../contracts/script): [`monad.json`](../../contracts/deployments/monad.json) (Monad, chain 143), [`base.json`](../../contracts/deployments/base.json) (Base, 8453) and [`xlayer.json`](../../contracts/deployments/xlayer.json) (X Layer, 196).

| Chain | Contract | Address |
|---|---|---|
| Monad | `MarginRouter` | `0xf5585feA7aeDC5e148201052f73139111810aA88` |
| Monad | `RiskManager` | `0xe8A2088020Ea61B77e33Df953abcc4004d9FC74F` |
| Monad | `Lens` | `0x92Da4B8c28FE980aAd902b0824aef5D90d6BCBF7` |
| Monad | `Liquidator` | `0x56d40aCD99F1537f2ecfCD6ba7B1E879F9aaFd39` |
| Monad | USDC vault (MetaMorpho) | `0xfB99A7E3f5571baA363d67F7823bb354cfd95447` |
| Monad | Timelock | `0xf1F6C17660Fa513A42565746a73C654886bd14Dd` |
| Monad | Previous `MarginRouter` (still closes positions) | `0xa3F19ac30Be34028D9a0CaAcaF00c0b7295Fc2E6` |
| Base | `MarginRouter` | `0xf5585feA7aeDC5e148201052f73139111810aA88` |
| Base | `RiskManager` | `0x8354ff472d87C942f9186acc83e0600424272594` |
| Base | `Lens` | `0xa8d15000992Cd055E7731E884D91b16F2123A327` |
| Base | `Liquidator` | `0x92Da4B8c28FE980aAd902b0824aef5D90d6BCBF7` |
| Base | USDC vault (MetaMorpho) | `0x58e732287C17922E9f071d09bC0D5bf5Dd7285b8` |
| Base | Timelock | `0xA0089B68a8CFf4d810985DF8503815b3d1344c67` |
| X Layer | `MarginRouter` | `0xf5585feA7aeDC5e148201052f73139111810aA88` |
| X Layer | `RiskManager` | `0x8354ff472d87C942f9186acc83e0600424272594` |
| X Layer | `Lens` | `0xa8d15000992Cd055E7731E884D91b16F2123A327` |
| X Layer | `Liquidator` | `0x92Da4B8c28FE980aAd902b0824aef5D90d6BCBF7` |
| X Layer | Timelock | `0xce171c460929433640f58dC5d3e9746Db00b420e` |
| All three | `SessionOracle` (Anchored, Monad) and `ChainlinkSessionOracle` (Chainlink feeds, all three chains), one per market | Listed per market in the deployment files |

The backend and the web app join the scope when they are in production.

## Out of scope

- Morpho, the swap aggregators and exchange pools (KyberSwap, 1inch, Aerodrome, OKX DEX, Uniswap), the stock tokens and their issuers (Anchored, xStocks, Coinbase), and the price feeds (Anchored, Chainlink). Report those to their own teams. We still want to hear about a flaw in how Levra uses them.
- Risks we already describe in [the public contract documentation](../public/contracts.md) and in the threat list of [07-testing-and-security.md](../07-testing-and-security.md): the issuer can block or change a token, the price can jump when the market reopens, the pools are small, the owner can change the settings listed there.
- Anything that needs the owner key, a keeper key or a user's own key to be stolen first.
- Losses from price movement, slippage a user accepted, or a failed transaction that only costs gas.
- Findings from automated tools with no working example.
- Attacks on the team's accounts, phishing, and denial of service against the website.

## Severity

| Level | Meaning | Examples |
|---|---|---|
| Critical | Theft or permanent lock of funds of users who did nothing wrong | Using the router's authorization on someone else's position. Making the router call an address other than the fixed exchange. Reducing a position that has protection off |
| High | Theft or lock of funds that needs an unusual but realistic condition, or a way to block closing | A keeper taking more than the fee and the price bound allow. A state in which a user cannot close, repay or add collateral |
| Medium | A rule in the risk layer can be bypassed without direct loss | Opening above the soft limit or the position cap. Opening on a stale price |
| Low | Wrong numbers or wrong events with no effect on funds | `Lens` returning a wrong liquidation price. An event with a wrong amount |

The team decides the level, and explains the reason in writing.

## Rewards

Not decided. See Q-29 in [09-decisions-and-questions.md](../09-decisions-and-questions.md).

## How to report

The private channel is not open yet (Q-29). When it is, a report should contain:

1. The contract and function.
2. What goes wrong and who loses what.
3. A working example as a Foundry test on a fork of the chain. `contracts/test/Base.t.sol` (Monad) and `contracts/test/StaleCloseChainlink.t.sol` (a Chainlink market) have the setup.
4. Your suggested fix, if you have one.
5. An address for the reward, and the chain.

Do not open a public GitHub issue for a security report.

## Rules

- Test on a local fork. Do not test against positions that are not yours on mainnet.
- Do not publish or share the finding before we confirm it is fixed.
- One reward per flaw. The first complete report wins.
- Team members and people who worked on the code are not eligible.

## What we promise

| Step | Time |
|---|---|
| Confirm that the report arrived | 2 days |
| First assessment and severity | 7 days |
| Fix or a written plan for critical and high findings | 30 days |
| Payment | 14 days after the fix is confirmed |

These times are a proposal. If a finding puts funds at risk right now, the guardian pauses new positions and tightens limits first (see "If something goes wrong" in 07). Closing stays open at all times.

We will not take legal action against anyone who follows these rules. This sentence needs review by counsel before it is published.
