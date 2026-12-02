import { earlyAccess } from "@/lib/content";
import { EarlyForm } from "./early-form";

export function EarlyAccess() {
  return (
    <section
      id="early-access"
      aria-labelledby="early-access-heading"
      className="mx-auto grid max-w-6xl gap-12 px-5 py-20 sm:px-6 md:py-28 lg:grid-cols-2 lg:items-start lg:gap-16 lg:px-8"
    >
      <div>
        <h2
          id="early-access-heading"
          className="text-[clamp(2rem,4vw+0.5rem,3.25rem)] leading-[1.02] font-extrabold tracking-[-0.035em]"
        >
          {earlyAccess.title}
        </h2>
        <p className="mt-4 max-w-[46ch] text-[1.0625rem] text-muted-foreground">{earlyAccess.body}</p>
      </div>
      <div className="min-w-0">
        <EarlyForm />
      </div>
    </section>
  );
}
