import { AppShell } from "@/components/AppShell";
import { Providers } from "../providers";

/** Wallet, data and region providers live with the app only, so the landing loads none of them. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      <AppShell>{children}</AppShell>
    </Providers>
  );
}
