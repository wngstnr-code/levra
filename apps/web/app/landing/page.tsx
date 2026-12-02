import { IntroLoader } from "@/components/landing/IntroLoader";
import { LandingBar } from "@/components/landing/LandingBar";
import { LandingClosing } from "@/components/landing/LandingClosing";
import { LandingDevices } from "@/components/landing/LandingDevices";
import { LandingNav } from "@/components/landing/LandingNav";
import { LandingStory } from "@/components/landing/LandingStory";
import { PhoneHero } from "@/components/landing/PhoneHero";

export default function LandingPage() {
  return (
    <>
      <IntroLoader />
      <LandingNav />
      <main id="content">
        <PhoneHero />
        <LandingStory />
        <LandingDevices />
      </main>
      <LandingClosing />
      <LandingBar />
    </>
  );
}
