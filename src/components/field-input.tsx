"use client";

import type { Field } from "@/lib/event-spec";

export const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const box =
  "w-full rounded-xl border border-hm-line bg-hm-bg px-4 py-3 text-base outline-none focus:border-hm-blue focus-visible:ring-2 focus-visible:ring-hm-blue/40";

export function FieldInput({
  field,
  value,
  error,
  onChange,
}: {
  field: Field;
  value: unknown;
  error?: string;
  onChange: (v: unknown) => void;
}) {
  const label = (
    <span className="font-medium">
      {field.label}
      {field.required && <span className="text-red-400" aria-hidden> *</span>}
    </span>
  );
  const err = error && <p role="alert" className="text-sm text-red-400">{error}</p>;

  if (field.type === "single" || field.type === "multi") {
    const multi = field.type === "multi";
    const selected = multi ? ((value as string[]) ?? []) : [value as string];
    return (
      <fieldset className="grid gap-2">
        <legend className="mb-2">{label}</legend>
        {field.options!.map((o) => {
          const on = selected.includes(o.id);
          return (
            <label
              key={o.id}
              className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 ${on ? "border-hm-blue bg-hm-blue/10" : "border-hm-line"}`}
            >
              <input
                type={multi ? "checkbox" : "radio"}
                name={field.id}
                checked={on}
                required={field.required && !multi}
                className="size-5 accent-hm-blue"
                onChange={() =>
                  onChange(multi ? (on ? selected.filter((s) => s !== o.id) : [...selected, o.id]) : o.id)
                }
              />
              <span className="flex-1">{o.label}</span>
              {!!o.price_cents && <span className="text-sm text-hm-blue-soft">{brl(o.price_cents)}</span>}
            </label>
          );
        })}
        {err}
      </fieldset>
    );
  }

  return (
    <label className="grid gap-2">
      {label}
      {field.type === "textarea" ? (
        <textarea className={box} rows={3} value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} maxLength={1000} />
      ) : (
        <input
          className={box}
          type={field.type === "number" ? "number" : "text"}
          inputMode={field.type === "number" ? "numeric" : undefined}
          value={(value as string | number) ?? ""}
          onChange={(e) => onChange(e.target.value)}
          maxLength={1000}
        />
      )}
      {err}
    </label>
  );
}
