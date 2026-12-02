"use client";

import { CircleAlert } from "lucide-react";
import { useId, type Ref } from "react";
import { earlyAccess } from "@/lib/content";
import { inputClass } from "./field";
import { Select, type SelectOption } from "./select";

const { countries, countryLabel, countryLocked } = earlyAccess.fields.mobile;

function PhFlag() {
  return (
    <svg aria-hidden viewBox="0 0 20 14" className="h-3.5 w-5 shrink-0 overflow-hidden rounded-[3px]">
      <rect width="20" height="7" fill="#0038a8" />
      <rect y="7" width="20" height="7" fill="#ce1126" />
      <path d="M0 0 10 7 0 14Z" fill="#fff" />
      <circle cx="3.2" cy="7" r="1.3" fill="#fcd116" />
    </svg>
  );
}

const options: SelectOption<string>[] = countries.map((c) => {
  const ph = c.code === "PH";
  return {
    value: c.code,
    label: `${c.name} (${c.dial})`,
    triggerLabel: c.dial,
    disabled: !ph,
    disabledReason: countryLocked,
    icon: ph ? (
      <PhFlag />
    ) : (
      <span aria-hidden className="grid h-3.5 w-5 shrink-0 place-items-center rounded-[3px] bg-border text-[8px] leading-none font-bold">
        {c.code}
      </span>
    ),
  };
});

/**
 * Philippine mobile number: a country picker locked to PH (others listed disabled) plus the national number.
 * The value is the national part as typed; wiring matches Field (aria-invalid, aria-describedby error + hint).
 */
export function PhoneField({
  label,
  hint,
  error,
  placeholder,
  value,
  onChange,
  name,
  ref,
}: {
  label: string;
  hint?: string;
  error?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  name?: string;
  ref?: Ref<HTMLInputElement>;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      <div className="mt-2 grid grid-cols-[auto_1fr] gap-2">
        <Select
          hideLabel
          label={countryLabel}
          value="PH"
          onChange={() => {}}
          options={options}
          className="w-[7.5rem]"
          popupClassName="w-72 max-w-[calc(100vw-3rem)]"
        />
        <input
          ref={ref}
          id={id}
          name={name}
          type="tel"
          autoComplete="tel-national"
          inputMode="tel"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={[errorId, hintId].filter(Boolean).join(" ") || undefined}
          className={`${inputClass} min-w-0`}
        />
      </div>
      {error ? (
        <p id={errorId} className="mt-2 flex gap-1.5 text-sm text-danger">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={hintId} className="mt-2 text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
