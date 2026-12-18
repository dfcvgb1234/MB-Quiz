"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Dictionary } from "@/lib/i18n";

export function CodeForm({ t, initialCode = "" }: { t: Dictionary; initialCode?: string }) {
  const router = useRouter();
  const [code, setCode] = useState(initialCode.replace(/\D/g, "").slice(0, 6));
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        if (code.length === 6) router.push(`/play/${code}`);
      }}
    >
      <div className="field">
        <label htmlFor="code">{t.gameCode}</label>
        <input
          id="code"
          className="input code"
          inputMode="numeric"
          autoComplete="off"
          placeholder="000000"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
        />
      </div>
      <button className="btn big" disabled={code.length !== 6}>
        {t.join}
      </button>
    </form>
  );
}
