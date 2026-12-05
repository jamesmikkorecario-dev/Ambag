"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { createGroup } from "@/app/(app)/app/groups/actions";
import { Button, buttonClass } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { groups as copy } from "@/lib/app-content";
import { useAction } from "./group-use-action";

type Kind = keyof typeof copy.kind;
const kinds = Object.keys(copy.kind) as Kind[];

export function GroupForm() {
  const [kind, setKind] = useState<Kind>("barkada");
  const { run, pending, result } = useAction(createGroup);
  const input = useRef<HTMLInputElement>(null);
  const failed = result && !result.ok ? result : undefined;
  useEffect(() => {
    if (failed?.fieldErrors?.name) input.current?.focus();
  }, [failed]);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    form.set("kind", kind);
    run(form);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {failed && !failed.fieldErrors ? (
        <p role="alert" className="text-sm text-danger">
          {failed.error}
        </p>
      ) : null}
      <Field
        ref={input}
        name="name"
        label={copy.form.nameLabel}
        placeholder={copy.form.namePlaceholder}
        autoComplete="off"
        maxLength={60}
        error={failed?.fieldErrors?.name}
      />
      <Segmented
        legend={copy.form.kindLabel}
        options={kinds.map((k) => copy.kind[k])}
        value={copy.kind[kind]}
        onChange={(label) => setKind(kinds.find((k) => copy.kind[k] === label)!)}
      />
      <div className="flex items-center justify-between gap-4">
        <Link href="/app/groups" className={buttonClass("soft")}>
          {copy.form.back}
        </Link>
        <Button type="submit" disabled={pending}>
          {pending ? copy.form.submitting : copy.form.submit}
        </Button>
      </div>
    </form>
  );
}
