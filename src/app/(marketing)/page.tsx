import type { Metadata } from "next";
import { EarlyAccess } from "@/components/sections/early-access";
import { Faq } from "@/components/sections/faq";
import { OrgFeatures } from "@/components/sections/org-features";
import { Pricing } from "@/components/sections/pricing";
import { SiteFooter } from "@/components/sections/site-footer";
import { SiteHeader } from "@/components/sections/site-header";
import { SocialProof } from "@/components/sections/social-proof";
import { Story } from "@/components/sections/story";
import { UtangTracker } from "@/components/sections/utang-tracker";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// Page composition (owned by Main). Each section lives in its own file with one owner.
// Flow: promise (story) → trust (proof) → depth (orgs, utang) → cost (pricing) → doubts (FAQ) → final CTA (early access) → footer.
export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <Story />
        <SocialProof />
        <OrgFeatures />
        <UtangTracker />
        <Pricing />
        <Faq />
        <EarlyAccess />
      </main>
      <SiteFooter />
    </>
  );
}
