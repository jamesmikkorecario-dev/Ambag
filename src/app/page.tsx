import { EarlyAccess } from "@/components/sections/early-access";
import { OrgFeatures } from "@/components/sections/org-features";
import { SiteFooter } from "@/components/sections/site-footer";
import { SiteHeader } from "@/components/sections/site-header";
import { Story } from "@/components/sections/story";
import { UtangTracker } from "@/components/sections/utang-tracker";

// Page composition (owned by Main). Each section lives in its own file with one owner.
export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <Story />
        <OrgFeatures />
        <UtangTracker />
        <EarlyAccess />
      </main>
      <SiteFooter />
    </>
  );
}
