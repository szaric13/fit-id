import { DigitalWardrobe } from "@/components/marketing/digital-wardrobe";
import { ExploreBrands } from "@/components/marketing/explore-brands";
import { Hero } from "@/components/marketing/hero";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { Questions } from "@/components/marketing/questions";
import { SmartSize } from "@/components/marketing/smart-size";
import { VirtualTryOn } from "@/components/marketing/virtual-try-on";

export default function HomePage() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <SmartSize />
      <VirtualTryOn />
      <DigitalWardrobe />
      <ExploreBrands />
      <Questions />
    </>
  );
}
