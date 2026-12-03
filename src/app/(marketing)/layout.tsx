import { SmoothScroll } from "@/components/smooth-scroll";

// Landing page only: Lenis smooth scroll and in-page anchor handling. The app (/app) scrolls natively.
export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return <SmoothScroll>{children}</SmoothScroll>;
}
