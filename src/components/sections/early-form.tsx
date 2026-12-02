"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Mascot } from "@/components/brand/mascot";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { earlyAccess as ea } from "@/lib/content";
import { easeOut } from "@/lib/motion";

const initial = { name: "", mobile: "", groupType: ea.fields.groupType.options[0], size: "", wallet: ea.fields.wallet.options[0] };
type Errors = { name?: string; mobile?: string; size?: string };

export function EarlyForm() {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(1);
  const [dir, setDir] = useState(1);
  const [v, setV] = useState<{ [K in keyof typeof initial]: string }>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const stepRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const moved = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const wasDone = useRef(false);

  const focusFirst = () => stepRef.current?.querySelector<HTMLElement>("input")?.focus();
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (done) {
      headingRef.current?.focus();
      wasDone.current = true;
    } else if (wasDone.current) {
      wasDone.current = false;
      focusFirst();
    }
  }, [done]);
  const set = (k: keyof typeof initial) => (value: string) => setV((s) => ({ ...s, [k]: value }));
  const focusInvalid = () => requestAnimationFrame(() => stepRef.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus());

  function go(to: number) {
    moved.current = true;
    setDir(to > step ? 1 : -1);
    setStep(to);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const next: Errors = {};
    if (step === 1) {
      if (!v.name.trim()) next.name = ea.fields.name.error;
      if (!/^09\d{9}$/.test(v.mobile.replace(/[\s-]/g, "").replace(/^\+63/, "0"))) next.mobile = ea.fields.mobile.error;
    } else {
      const n = Number(v.size);
      if (!/^\d+$/.test(v.size.trim()) || n < 2 || n > 500) next.size = ea.fields.groupSize.error;
    }
    setErrors(next);
    if (Object.keys(next).length) return focusInvalid();
    if (step === 1) return go(2);
    setBusy(true);
    timer.current = setTimeout(() => {
      setBusy(false);
      setDone(true);
    }, 600);
  }

  function reset() {
    moved.current = false;
    setV(initial);
    setErrors({});
    setStep(1);
    setDone(false);
  }

  const slide = reduce ? 0 : 16;

  return (
    <div className="neu-raised rounded-[2rem] p-5 sm:p-8">
      <p role="status" className="sr-only">
        {done ? `${ea.success.title} ${ea.success.body(v.name.trim().split(/\s+/)[0])}` : ""}
      </p>
      {done ? (
        <div className="flex flex-col items-start gap-3 py-4">
          <motion.div
            initial={reduce ? false : { opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2, ease: easeOut }}
          >
            <Mascot pose="cheer" size={112} />
          </motion.div>
          <h3 ref={headingRef} tabIndex={-1} className="text-[1.25rem] font-bold tracking-[-0.02em] outline-none">
            {ea.success.title}
          </h3>
          <p className="max-w-[46ch] text-muted-foreground">{ea.success.body(v.name.trim().split(/\s+/)[0])}</p>
          <Button variant="soft" className="mt-2" onClick={reset}>
            {ea.success.again}
          </Button>
        </div>
      ) : (
        <form noValidate onSubmit={submit}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-mono text-xs font-medium text-muted-foreground tabular-nums">Step {step} of 2</p>
            <p className="text-sm font-semibold">{ea.steps[step - 1]}</p>
          </div>
          <div
            role="progressbar"
            aria-label="Sign-up progress"
            aria-valuemin={0}
            aria-valuemax={2}
            aria-valuenow={step}
            aria-valuetext={`Step ${step} of 2`}
            className="neu-inset mt-3 h-3 overflow-hidden rounded-full p-0.5"
          >
            <motion.div
              className="h-full origin-left rounded-full bg-accent-solid"
              initial={false}
              animate={{ scaleX: step / 2 }}
              transition={reduce ? { duration: 0.15 } : { duration: 0.3, ease: easeOut }}
            />
          </div>

          <div className="relative mt-6 min-h-80 overflow-x-clip">
            <AnimatePresence mode="wait" initial={false} custom={dir}>
              <motion.div
                key={step}
                ref={stepRef}
                custom={dir}
                variants={{
                  in: (d: number) => ({ opacity: 0, x: slide * d }),
                  show: { opacity: 1, x: 0 },
                  out: (d: number) => ({ opacity: 0, x: -slide * d * 0.5 }),
                }}
                initial="in"
                animate="show"
                exit="out"
                onAnimationComplete={(d) => {
                  // Don't steal focus if the user already moved into the new step (e.g. submitted and got an error).
                  if (d === "show" && moved.current && !stepRef.current?.contains(document.activeElement)) focusFirst();
                }}
                transition={{ duration: 0.2, ease: easeOut }}
                className="flex flex-col gap-5"
              >
                {step === 1 ? (
                  <>
                    <Field
                      label={ea.fields.name.label}
                      hint={ea.fields.name.hint}
                      error={errors.name}
                      autoComplete="given-name"
                      value={v.name}
                      onChange={(e) => set("name")(e.target.value)}
                    />
                    <Field
                      label={ea.fields.mobile.label}
                      hint={ea.fields.mobile.hint}
                      error={errors.mobile}
                      type="tel"
                      autoComplete="tel"
                      placeholder={ea.fields.mobile.placeholder}
                      value={v.mobile}
                      onChange={(e) => set("mobile")(e.target.value)}
                    />
                  </>
                ) : (
                  <>
                    <Segmented
                      legend={ea.fields.groupType.label}
                      options={ea.fields.groupType.options}
                      value={v.groupType as (typeof ea.fields.groupType.options)[number]}
                      onChange={set("groupType")}
                    />
                    <Field
                      label={ea.fields.groupSize.label}
                      hint={ea.fields.groupSize.hint}
                      error={errors.size}
                      inputMode="numeric"
                      value={v.size}
                      onChange={(e) => set("size")(e.target.value)}
                    />
                    <Segmented
                      legend={ea.fields.wallet.label}
                      options={ea.fields.wallet.options}
                      value={v.wallet as (typeof ea.fields.wallet.options)[number]}
                      onChange={set("wallet")}
                    />
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            {step === 2 ? (
              <Button variant="soft" onClick={() => go(1)}>
                {ea.back}
              </Button>
            ) : (
              <span aria-hidden />
            )}
            <Button type="submit" className="ml-auto">
              {step === 1 ? ea.continue : busy ? ea.submitting : ea.submit}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
