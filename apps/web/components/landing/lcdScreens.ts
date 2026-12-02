/**
 * Pictures for the classic phone screens, drawn in LCD cells (white on black). They show words and icons only: the
 * one number on any screen is the live price the hero reads from the API.
 */

type G = CanvasRenderingContext2D;

const font = (g: G, px: number) => (g.font = `bold ${px}px ui-monospace, Menlo, monospace`);

function center(g: G, text: string, y: number, px: number, w: number) {
  font(g, px);
  g.fillText(text, Math.round((w - g.measureText(text).width) / 2), y);
}

function statusBar(g: G, w: number) {
  for (let i = 0; i < 4; i++) g.fillRect(2 + i * 3, 7 - i * 2, 2, 2 + i * 2);
  g.fillRect(w - 13, 2, 10, 6);
  g.fillRect(w - 3, 4, 1, 2);
  g.clearRect(w - 12, 3, 8, 4);
  g.fillRect(w - 11, 4, 5, 2);
}

function softKeys(g: G, left: string, right: string, w: number, h: number) {
  font(g, 7);
  g.fillText(left, 2, h - 9);
  g.fillText(right, w - 2 - g.measureText(right).width, h - 9);
}

function arrow(g: G, x: number, y: number, size: number, up: boolean) {
  g.beginPath();
  if (up) {
    g.moveTo(x, y + size);
    g.lineTo(x + size / 2, y);
    g.lineTo(x + size, y + size);
  } else {
    g.moveTo(x, y);
    g.lineTo(x + size / 2, y + size);
    g.lineTo(x + size, y);
  }
  g.closePath();
  g.fill();
}

/** A stepped line that rises or falls: an icon for the direction, not a price history. */
function trend(g: G, x: number, y: number, w: number, h: number, up: boolean) {
  const steps = [0, 0.15, 0.1, 0.35, 0.3, 0.55, 0.5, 0.8, 1];
  g.lineWidth = 2;
  g.beginPath();
  steps.forEach((v, i) => {
    const px = x + (i / (steps.length - 1)) * w;
    const py = up ? y + h - v * h : y + v * h;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  });
  g.stroke();
}

export type HeroQuote = { symbol: string; price: string } | null;

export function heroScreen(quote: HeroQuote) {
  return (g: G, w: number, h: number) => {
    statusBar(g, w);
    center(g, "LEVRA", 12, 15, w);
    if (quote) {
      center(g, quote.symbol, 32, 9, w);
      center(g, quote.price, 43, 11, w);
    } else {
      center(g, "STOCKS", 34, 9, w);
      center(g, "ON CHAIN", 44, 9, w);
    }
    softKeys(g, "LONG", "SHORT", w, h);
  };
}

export const gridScreens = {
  long: (g: G, w: number, h: number) => {
    statusBar(g, w);
    center(g, "LONG", 11, 12, w);
    trend(g, 8, 26, w - 16, h - 40, true);
    softKeys(g, "BUY", "MORE", w, h);
  },
  short: (g: G, w: number, h: number) => {
    statusBar(g, w);
    center(g, "SHORT", 11, 12, w);
    trend(g, 8, 26, w - 16, h - 40, false);
    softKeys(g, "SELL", "MORE", w, h);
  },
  lend: (g: G, w: number) => {
    center(g, "LEND", 4, 12, w);
    center(g, "EARN %", 18, 10, w);
    arrow(g, w / 2 - 5, 31, 9, true);
  },
  guard: (g: G, w: number, h: number) => {
    statusBar(g, w);
    g.beginPath();
    g.arc(w / 2, 27, 10, 0, Math.PI * 2);
    g.fill();
    g.globalCompositeOperation = "destination-out";
    g.beginPath();
    g.arc(w / 2 + 5, 24, 9, 0, Math.PI * 2);
    g.fill();
    g.globalCompositeOperation = "source-over";
    center(g, "WEEKEND", 44, 9, w);
    center(g, "GUARD", 55, 9, w);
    softKeys(g, "ON", "INFO", w, h);
  },
  chains: (g: G, w: number, h: number) => {
    statusBar(g, w);
    center(g, "NETWORK", 13, 9, w);
    font(g, 8);
    ["MONAD", "BASE", "X LAYER"].forEach((name, i) => {
      g.fillRect(8, 31 + i * 13, 3, 3);
      g.fillText(name, 15, 28 + i * 13);
    });
    softKeys(g, "OK", "BACK", w, h);
  },
  agent: (g: G, w: number, h: number) => {
    g.lineWidth = 1;
    g.strokeRect(4.5, 4.5, w - 9, h - 15);
    g.fillRect(12, h - 11, 6, 4);
    font(g, 8);
    g.fillText("AGENT:", 8, 8);
    g.fillText("READY.", 8, 19);
    g.fillText("SIGN?", 8, 30);
  },
};

/** A title, up to two short lines and the soft key labels: the screen each key of the hero phone shows. */
function card(title: string, lines: string[], left = "BACK", right = "OK", icon?: (g: G, w: number, h: number) => void) {
  return (g: G, w: number, h: number) => {
    statusBar(g, w);
    center(g, title, 14, title.length > 6 ? 10 : 13, w);
    if (icon) icon(g, w, h);
    else lines.forEach((l, i) => center(g, l, 32 + i * 10, 8, w));
    softKeys(g, left, right, w, h);
  };
}

const up = (g: G, w: number, h: number) => trend(g, 10, 24, w - 20, h - 42, true);
const down = (g: G, w: number, h: number) => trend(g, 10, 24, w - 20, h - 42, false);

/** What the hero phone shows when one of its keys is pressed. Words only, apart from the live price on "*". */
export function keyScreen(key: string, quote: HeroQuote) {
  switch (key) {
    case "1":
    case "soft-l":
      return card("LONG", [], "BUY", "MORE", up);
    case "2":
    case "soft-r":
      return card("SHORT", [], "SELL", "LESS", down);
    case "3":
      return card("LEND", ["EARN", "INTEREST"]);
    case "4":
      return card("MONAD", ["CHAIN", "SUPPORTED"]);
    case "5":
      return card("BASE", ["CHAIN", "SUPPORTED"]);
    case "6":
      return card("X LAYER", ["CHAIN", "SUPPORTED"]);
    case "7":
      return card("ONE", ["ACCOUNT FOR", "EVERYTHING"]);
    case "8":
      return card("DEPOSIT", ["FROM", "ANY CHAIN"]);
    case "9":
      return card("YOURS", ["OWN MORPHO", "POSITION"]);
    case "*":
      return quote ? card(quote.symbol, [quote.price, "LIVE"]) : card("PRICES", ["FROM THE", "ORACLE"]);
    case "#":
      return card("OPEN", ["THE APP", "TO TRADE"], "BACK", "GO");
    case "dpad":
      return card("COLOR", ["NEW", "BACKDROP"]);
    default:
      return heroScreen(quote);
  }
}
