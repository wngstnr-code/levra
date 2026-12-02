import { IntroLoader } from "@/components/landing/IntroLoader";
import { LandingBar } from "@/components/landing/LandingBar";
import { LandingNav } from "@/components/landing/LandingNav";
import { PhoneHero } from "@/components/landing/PhoneHero";

export default function LandingPage() {
  return (
    <>
      <IntroLoader />
      <LandingNav />
      <main id="content">
        <PhoneHero />
      </main>
      <LandingBar />
    </>
  );
}
