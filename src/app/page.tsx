import { ArrowRight, Boxes, Gauge, ShieldCheck } from "lucide-react";
import { HeroCanvas } from "@/components/hero-canvas";
import { ThemeToggle } from "@/components/theme-provider";

// Mockup copy: "Orbit" is a placeholder product, not a real brand.
const features = [
  { icon: Boxes, title: "Composable", body: "Placeholder copy: describe the first benefit in one short sentence." },
  { icon: Gauge, title: "Fast by default", body: "Placeholder copy: describe the second benefit in one short sentence." },
  { icon: ShieldCheck, title: "Secure", body: "Placeholder copy: describe the third benefit in one short sentence." },
];

export default function Home() {
  return (
    <>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <span className="font-mono text-sm tracking-wide">ORBIT</span>
        <nav aria-label="Main" className="flex items-center gap-6 text-sm">
          <a href="#features" className="hidden hover:text-accent sm:inline">Features</a>
          <a href="#get-started" className="hidden hover:text-accent sm:inline">Get started</a>
          <ThemeToggle />
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-6 pt-8 pb-20 md:grid-cols-2 md:pt-16">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">Design mockup</p>
            <h1 className="mt-4 text-5xl leading-[1.02] font-bold tracking-tight md:text-7xl">
              Build in a new dimension.
            </h1>
            <p className="mt-6 max-w-md text-lg text-muted-foreground">
              Placeholder headline copy for a product landing page with an interactive 3D hero. Move your pointer over the shape.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#get-started" className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-medium text-accent-foreground">
                Get started <ArrowRight aria-hidden className="size-4" />
              </a>
              <a href="#features" className="rounded-full border border-border px-6 py-3 font-medium hover:border-accent">
                See features
              </a>
            </div>
          </div>
          <div className="flex justify-center">
            <HeroCanvas />
          </div>
        </section>

        <section id="features" aria-labelledby="features-heading" className="border-t border-border">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <h2 id="features-heading" className="text-3xl font-semibold tracking-tight">Features</h2>
            <ul className="mt-10 grid gap-6 md:grid-cols-3">
              {features.map(({ icon: Icon, title, body }) => (
                <li key={title} className="rounded-2xl border border-border bg-surface p-6">
                  <Icon aria-hidden className="size-6 text-accent" />
                  <h3 className="mt-4 text-lg font-semibold">{title}</h3>
                  <p className="mt-2 text-muted-foreground">{body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="get-started" aria-labelledby="cta-heading" className="border-t border-border">
          <div className="mx-auto max-w-6xl px-6 py-20 text-center">
            <h2 id="cta-heading" className="text-3xl font-semibold tracking-tight md:text-4xl">Ready to launch?</h2>
            <p className="mx-auto mt-4 max-w-md text-muted-foreground">Placeholder call-to-action copy.</p>
            <a href="#" className="mt-8 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-medium text-accent-foreground">
              Start free <ArrowRight aria-hidden className="size-4" />
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <p className="mx-auto max-w-6xl px-6 py-8 font-mono text-xs text-muted-foreground">
          Orbit is a design mockup. Not a real product.
        </p>
      </footer>
    </>
  );
}
