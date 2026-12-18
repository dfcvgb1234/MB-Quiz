"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CodeForm } from "@/components/CodeForm";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { post } from "@/lib/client";
import { dictionary, errorText } from "@/lib/i18n";
import { writeHostToken } from "@/lib/storage";
import { useDocumentLanguage, usePreferredLanguage } from "@/lib/usePreferredLanguage";

export function Landing() {
  const router = useRouter();
  const [language, setLanguage] = usePreferredLanguage();
  const t = dictionary(language);
  useDocumentLanguage(language);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const host = async () => {
    setBusy(true);
    setError(null);
    try {
      const { code, hostToken } = await post<{ code: string; hostToken: string }>(
        "/api/games",
        { language },
      );
      writeHostToken(code, hostToken);
      router.push(`/host/${code}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.couldNotCreate);
      setBusy(false);
    }
  };

  return (
    <main className="shell landing">
      <h1 className="brand">
        MB <span>Quiz</span>
      </h1>
      <p className="tagline">{t.tagline}</p>
      <div className="lang-row">
        <LanguageSwitch value={language} onChange={setLanguage} label={t.language} />
      </div>
      <div className="landing-grid">
        <section className="card stack">
          <h2>{t.joinAGame}</h2>
          <CodeForm t={t} />
        </section>
        <section className="card stack">
          <h2>{t.hostAGame}</h2>
          <p className="muted" style={{ margin: 0 }}>
            {t.hostIntro}
          </p>
          <button className="btn big" onClick={host} disabled={busy}>
            {busy ? t.creating : t.hostAGame}
          </button>
          {error && <p className="error">{errorText(language, error)}</p>}
        </section>
      </div>
    </main>
  );
}
