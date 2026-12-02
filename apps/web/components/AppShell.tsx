import { Footer } from "@/components/Footer";
import { BottomNav, Header } from "@/components/Header";
import { StatusBanners } from "@/components/StatusBanners";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main id="content" tabIndex={-1} className="mx-auto max-w-[1440px] space-y-4 px-4 pt-2 pb-8 outline-none sm:px-12">
        <StatusBanners />
        {children}
      </main>
      <Footer />
      <BottomNav />
    </>
  );
}
