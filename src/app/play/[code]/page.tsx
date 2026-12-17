import { Suspense } from "react";
import { PlayRoom } from "@/components/PlayRoom";

export default async function PlayPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return (
    <Suspense fallback={<div className="center-screen"><div className="spinner" /></div>}>
      <PlayRoom code={code} />
    </Suspense>
  );
}
