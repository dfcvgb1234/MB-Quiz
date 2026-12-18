import { JoinScreen } from "@/components/JoinScreen";

export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await searchParams;
  return <JoinScreen initialCode={code ?? ""} />;
}
