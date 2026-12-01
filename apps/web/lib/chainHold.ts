import { useSyncExternalStore } from "react";

let holds = 0;
const listeners = new Set<() => void>();

function change(by: number) {
  holds += by;
  listeners.forEach((l) => l());
}

export const chainHeld = () => holds > 0;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Keeps the header from switching the wallet back to the page's chain while `run` works on another one. */
export async function withChainHold<T>(run: () => Promise<T>): Promise<T> {
  change(1);
  try {
    return await run();
  } finally {
    change(-1);
  }
}

export function useChainHeld(): boolean {
  return useSyncExternalStore(subscribe, chainHeld, () => false);
}
