"use client";

import { CodeForm } from "@/components/CodeForm";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { dictionary } from "@/lib/i18n";
import { useDocumentLanguage, usePreferredLanguage } from "@/lib/usePreferredLanguage";

export function JoinScreen({ initialCode }: { initialCode: string }) {
  const [language, setLanguage] = usePreferredLanguage();
  const t = dictionary(language);
  useDocumentLanguage(language);
  return (
    <main className="shell landing">
      <h1 className="brand">
        MB <span>Quiz</span>
      </h1>
      <div className="lang-row">
        <LanguageSwitch value={language} onChange={setLanguage} label={t.language} />
      </div>
      <section className="card stack" style={{ maxWidth: 420, width: "100%", margin: "0 auto" }}>
        <h2>{t.joinAGame}</h2>
        <CodeForm t={t} initialCode={initialCode} />
      </section>
    </main>
  );
}
