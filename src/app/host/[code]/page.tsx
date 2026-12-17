import { Suspense } from "react";
import { HostRoom } from "@/components/HostRoom";

export default async function HostPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return (
    <Suspense fallback={<div className="center-screen"><div className="spinner" /></div>}>
      <HostRoom code={code} />
    </Suspense>
  );
}
