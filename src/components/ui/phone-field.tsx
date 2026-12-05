"use client";

import type { Ref } from "react";
import { sanitizePhone } from "@/lib/input-filter";
import { FieldMessages, inputClass, labelClass, useFieldIds } from "./field";
import { Select, type SelectOption } from "./select";

const countryLabel = "Country code";
/** Ambag is in the Philippines only for now; other countries show disabled with this reason. */
const countryLocked = "Ambag is in the Philippines only for now.";
const countries = [
  { code: "PH", name: "Philippines", dial: "+63" },
  { code: "SG", name: "Singapore", dial: "+65" },
  { code: "US", name: "United States", dial: "+1" },
  { code: "AE", name: "United Arab Emirates", dial: "+971" },
];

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
  const { id, hintId, errorId, describedBy } = useFieldIds(hint, error);
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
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
          onChange={(e) => onChange(sanitizePhone(e.target.value))}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`${inputClass} min-w-0`}
        />
      </div>
      <FieldMessages errorId={errorId} error={error} hintId={hintId} hint={hint} />
    </div>
  );
}
