"use client";

import { LANGUAGE_LABELS, LANGUAGES, type Language } from "@/lib/i18n";

export function LanguageSwitch({
  value,
  onChange,
  label,
  disabled,
}: {
  value: Language;
  onChange: (language: Language) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <div className="lang-switch" role="group" aria-label={label}>
      {LANGUAGES.map((l) => (
        <button
          key={l}
          type="button"
          className={l === value ? "active" : undefined}
          aria-pressed={l === value}
          disabled={disabled}
          onClick={() => onChange(l)}
        >
          {LANGUAGE_LABELS[l]}
        </button>
      ))}
    </div>
  );
}
