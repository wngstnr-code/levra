"use client";

import { useEffect, useState } from "react";
import { renderDevices, type DeviceShot } from "./deviceRender";
import { onIntroDone } from "./IntroLoader";
import { gridScreens } from "./lcdScreens";
import { LCD_AMBER, LCD_BLUE, LCD_GREEN } from "./retroDevice";

export type DeviceItem = { key: keyof typeof gridScreens; title: string; body: string; href: string; shot: DeviceShot };

/** The features of the grid, one classic phone each. No numbers on the screens: these are words and icons. */
export const deviceItems: DeviceItem[] = [
  { key: "long", title: "Long", body: "Buy tokenized stocks with leverage.", href: "/base/trade", shot: { spec: { kind: "candybar", body: "#16171b", keys: "#d4ee8c", lcd: LCD_GREEN }, screen: gridScreens.long, pose: [0.18, -0.42, 0.08] } },
  { key: "short", title: "Short", body: "Profit when a stock falls.", href: "/base/trade?side=short", shot: { spec: { kind: "flip", body: "#a8b8ff", keys: "#16171b", lcd: LCD_BLUE }, screen: gridScreens.short, pose: [0.12, 0.38, -0.06] } },
  { key: "lend", title: "Lend", body: "Lend USDC or stocks and earn interest.", href: "/base/earn", shot: { spec: { kind: "pager", body: "#f3d98b", keys: "#16171b", lcd: LCD_AMBER }, screen: gridScreens.lend, pose: [0.32, -0.3, 0.12], fill: 0.55 } },
  { key: "guard", title: "Weekend guard", body: "Limits drop before the market closes, so a Monday gap is less likely to reach liquidation.", href: "/monad/help#risks", shot: { spec: { kind: "brick", body: "#a9d3ae", keys: "#16171b", lcd: LCD_GREEN }, screen: gridScreens.guard, pose: [0.14, 0.45, 0.05] } },
  { key: "chains", title: "Three chains", body: "Monad, Base and X Layer. Bring USDC from other chains with Circle.", href: "/monad/deposit", shot: { spec: { kind: "candybar", body: "#c7b6f2", keys: "#16171b", lcd: LCD_BLUE }, screen: gridScreens.chains, pose: [0.2, -0.35, -0.1] } },
  { key: "agent", title: "AI agent", body: "An agent prepares the trade. You review it and sign in the app.", href: "/monad/help#agents", shot: { spec: { kind: "flip", body: "#f5a985", keys: "#16171b", lcd: LCD_GREEN }, screen: gridScreens.agent, pose: [0.1, 0.5, 0.07] } },
];

/** Close-up for the showcase and the closing phone, from the same parts. */
const extraShots: DeviceShot[] = [
  { spec: { kind: "candybar", body: "#16171b", keys: "#d4ee8c", lcd: LCD_GREEN }, screen: gridScreens.long, pose: [0.55, -0.55, 0.45], fill: 2.4 },
  { spec: { kind: "brick", body: "#16171b", keys: "#d4ee8c", lcd: LCD_GREEN }, screen: gridScreens.agent, pose: [0.05, -0.2, -0.12], fill: 0.95 },
];

type Images = { grid: string[]; macro: string; closing: string };
let cache: Images | null = null;
let pending: Promise<Images | null> | null = null;

/** Renders every device once per page load, after the intro and the hero entrance, and shares the images. */
export function useDeviceImages() {
  const [images, setImages] = useState(cache);
  useEffect(() => {
    if (cache) return;
    let live = true;
    const off = onIntroDone(() => {
      // The hero entrance runs for about two seconds after the hand-over; the devices wait for it.
      pending ??= new Promise<void>((done) => window.setTimeout(done, 2400))
        .then(async () => {
          const grid = await renderDevices(deviceItems.map((d) => d.shot), 560, 640);
          const [macro] = await renderDevices([extraShots[0]!], 1600, 1000);
          const [closing] = await renderDevices([extraShots[1]!], 640, 900);
          cache = { grid, macro: macro!, closing: closing! };
          return cache as Images | null;
        })
        // Without WebGL the sections keep their text and leave the devices out.
        .catch(() => null);
      void pending.then((c) => live && c && setImages(c));
    });
    return () => {
      live = false;
      off();
    };
  }, []);
  return images;
}
