"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CodeForm } from "@/components/CodeForm";
import { post } from "@/lib/client";
import { writeHostToken } from "@/lib/storage";

export function Landing() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const host = async () => {
    setBusy(true);
    setError(null);
    try {
      const { code, hostToken } = await post<{ code: string; hostToken: string }>(
        "/api/games",
        {},
      );
      writeHostToken(code, hostToken);
      router.push(`/host/${code}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create a game");
      setBusy(false);
    }
  };

  return (
    <main className="shell landing">
      <h1 className="brand">
        MB <span>Quiz</span>
      </h1>
      <p className="tagline">Live trivia for the whole room.</p>
      <div className="landing-grid">
        <section className="card stack">
          <h2>Join a game</h2>
          <CodeForm />
        </section>
        <section className="card stack">
          <h2>Host a game</h2>
          <p className="muted" style={{ margin: 0 }}>
            Open this on the big screen. Players join with the code from their phone or laptop.
          </p>
          <button className="btn big" onClick={host} disabled={busy}>
            {busy ? "Creating…" : "Host a game"}
          </button>
          {error && <p className="error">{error}</p>}
        </section>
      </div>
    </main>
  );
}
