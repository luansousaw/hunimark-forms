"use client";

import { useState } from "react";

export function CopyButton({ text, label, className = "" }: { text: string; label: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      disabled={!text}
      className={`rounded-full border border-hm-line bg-white px-4 py-2 text-sm font-medium text-hm-navy hover:bg-hm-raised disabled:opacity-50 ${className}`}
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? "Copiado ✓" : label}
    </button>
  );
}
