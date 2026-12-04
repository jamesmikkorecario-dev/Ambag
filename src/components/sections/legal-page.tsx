import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { legal } from "@/lib/content";

type Doc = (typeof legal)["privacy"] | (typeof legal)["terms"];

/** Plain reading page for Privacy and Terms: no motion, 65ch measure, same tokens as the landing page. */
export function LegalPage({ doc }: { doc: Doc }) {
  return (
    <main className="mx-auto max-w-[65ch] px-5 py-10 sm:py-16">
      <Link href="/" aria-label={legal.back} className="inline-flex min-h-11 items-center">
        <Logo size={28} />
      </Link>
      <h1 className="mt-8 text-[clamp(2rem,4vw+0.5rem,3rem)] leading-[1.08] font-extrabold tracking-[-0.035em]">{doc.title}</h1>
      <p className="mt-3 text-lg text-muted-foreground">{doc.lede}</p>
      <p className="mt-2 text-sm text-muted-foreground">{legal.updatedLabel} {legal.updated}</p>
      {doc.sections.map((s) => (
        <section key={s.heading} className="mt-10">
          <h2 className="text-xl font-bold tracking-[-0.02em]">{s.heading}</h2>
          {s.body.map((p) => (
            <p key={p} className="mt-3">
              {p}
            </p>
          ))}
        </section>
      ))}
      <section className="mt-10">
        <h2 className="text-xl font-bold tracking-[-0.02em]">{legal.contactTitle}</h2>
        <p className="mt-3">
          <a href={`mailto:${legal.contact}`} className="underline underline-offset-4 hover:text-accent">
            {legal.contact}
          </a>
        </p>
      </section>
      <Link href="/" className="mt-12 inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:text-accent">
        {legal.back}
      </Link>
    </main>
  );
}
