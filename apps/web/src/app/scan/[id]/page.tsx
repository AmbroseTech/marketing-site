import { ScanRoom } from "@/components/ScanRoom";

export default async function ScanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ScanRoom scanId={id} />;
}
