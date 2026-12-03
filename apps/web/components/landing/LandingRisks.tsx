import { GAP_TABLE_SOURCE, gapTable } from "@levra/shared/gaps";
import { appLink } from "./links";

const SYMBOLS = ["SPY", "QQQ", "AAPL", "TSLA", "NVDA", "HOOD"] as const;
const pct = (bps: number) => `${(bps / 100).toFixed(1)}%`.replace("-", "−");
const POINTER = "cursor-[url(/cursor/pointer.svg)_28_28,pointer]";

const risks = [
  ["Prices jump over the weekend", "Stocks stop trading on Friday and open on Monday at a new price. Levra lowers how much you can borrow before the close, but a gap can still reach liquidation."],
  ["Leverage cuts both ways", "A small move against you is a large move in your position. Liquidation takes part of your collateral."],
  ["Limits are initial proposals", "Every limit in Levra is a first proposal. None of them is tested in a real market yet, and the contracts are not audited."],
] as const;

/** The risks, in plain words, with the worst Monday opens from the real gap table. */
export function LandingRisks() {
  const from = GAP_TABLE_SOURCE.from.slice(0, 4);
  const to = GAP_TABLE_SOURCE.to.slice(0, 4);
  return (
    <section id="risks" aria-label="Risks" className="relative bg-peach px-[5vw] pt-[14vh] pb-[16vh] text-ink">
      <p className="font-[family-name:var(--font-dm-mono)] text-[11px] tracking-[0.08em] uppercase">Risks</p>
      <h2 className="mt-6 max-w-[1300px] font-[family-name:var(--font-display)] text-[6vw] leading-[0.9] font-extrabold tracking-[-0.04em] uppercase max-md:text-[12vw]">
        The market closes. Your token doesn&apos;t.
      </h2>

      <div className="mt-[10vh] grid grid-cols-12 gap-x-[3vw] gap-y-12">
        <ul className="col-span-6 space-y-8 max-md:col-span-12">
          {risks.map(([title, body]) => (
            <li key={title} className="border-t-2 border-ink pt-4">
              <h3 className="font-[family-name:var(--font-dm-sans)] text-[20px] font-bold">{title}</h3>
              <p className="mt-2 max-w-[520px] font-[family-name:var(--font-dm-mono)] text-[13px] leading-[1.5] text-ink/80">{body}</p>
            </li>
          ))}
          <li>
            <a href={appLink("/monad/help#risks")} target="_blank" rel="noopener noreferrer" className={`inline-block border-b-2 border-ink font-[family-name:var(--font-dm-mono)] text-[12px] tracking-[0.06em] uppercase ${POINTER}`}>
              Read the full risk disclosure ↗
            </a>
          </li>
        </ul>

        <figure className="col-span-5 col-start-8 rounded-[20px] bg-ink p-6 text-lime max-md:col-span-12 max-md:col-start-1">
          <figcaption className="font-[family-name:var(--font-pixel)] text-[11px] leading-[1.6]">WORST MONDAY OPEN</figcaption>
          <p className="mt-1 font-[family-name:var(--font-dm-mono)] text-[11px] text-lime/60">
            Friday close to Monday open, {from} to {to}
          </p>
          <table className="mt-6 w-full font-[family-name:var(--font-dm-mono)] text-[13px]">
            <tbody>
              {SYMBOLS.map((s) => (
                <tr key={s} className="border-t border-lime/15">
                  <th scope="row" className="py-2.5 text-left font-normal">{s}</th>
                  <td className="py-2.5 text-right text-white">{pct(gapTable[s].worstDropBps)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </figure>
      </div>
    </section>
  );
}
