import { CodeForm } from "@/components/CodeForm";

export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await searchParams;
  return (
    <main className="shell landing">
      <h1 className="brand">
        MB <span>Quiz</span>
      </h1>
      <section className="card stack" style={{ maxWidth: 420, width: "100%", margin: "0 auto" }}>
        <h2>Join a game</h2>
        <CodeForm initialCode={code ?? ""} />
      </section>
    </main>
  );
}
