import { IntroLoader } from "@/components/landing/IntroLoader";
import { LandingBar } from "@/components/landing/LandingBar";
import { LandingClosing } from "@/components/landing/LandingClosing";
import { LandingDevices } from "@/components/landing/LandingDevices";
import { LandingNav } from "@/components/landing/LandingNav";
import { LandingRisks } from "@/components/landing/LandingRisks";
import { LandingSteps } from "@/components/landing/LandingSteps";
import { LandingStory } from "@/components/landing/LandingStory";
import { PhoneHero } from "@/components/landing/PhoneHero";
import { SmoothScroll } from "@/components/landing/SmoothScroll";

export default function LandingPage() {
  return (
    <>
      <SmoothScroll />
      <IntroLoader />
      <LandingNav />
      <main id="content">
        <PhoneHero />
        <LandingStory />
        <LandingSteps />
        <LandingRisks />
        <LandingDevices />
      </main>
      <LandingClosing />
      <LandingBar />
    </>
  );
}
