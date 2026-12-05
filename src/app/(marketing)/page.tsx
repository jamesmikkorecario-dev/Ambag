import type { Metadata } from "next";
import { Faq } from "@/components/sections/faq";
import { OrgFeatures } from "@/components/sections/org-features";
import { Pricing } from "@/components/sections/pricing";
import { SiteFooter } from "@/components/sections/site-footer";
import { SiteHeader } from "@/components/sections/site-header";
import { Start } from "@/components/sections/start";
import { Story } from "@/components/sections/story";
import { UtangTracker } from "@/components/sections/utang-tracker";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// Page composition (owned by Main). Each section lives in its own file with one owner.
// Flow: promise (story) → depth (orgs, utang) → cost (pricing) → doubts (FAQ) → final CTA (start splitting) → footer.
export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <Story />
        <OrgFeatures />
        <UtangTracker />
        <Pricing />
        <Faq />
        <Start />
      </main>
      <SiteFooter />
    </>
  );
}
