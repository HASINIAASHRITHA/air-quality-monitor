import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NODES } from "@/lib/nodes";
import { NodeDetailPageClient } from "@/components/nodes/NodeDetailPageClient";

export function generateStaticParams() {
  return NODES.map((node) => ({ id: String(node.id) }));
}

async function ResolvedNodePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const nodeId = Number(id);

  if (!Number.isInteger(nodeId) || nodeId < 1 || nodeId > NODES.length) {
    notFound();
  }

  return <NodeDetailPageClient nodeId={nodeId} />;
}

export default function NodeSubpage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="min-h-[calc(100vh-68px)] bg-[#f7f9fc] px-7 py-6">
          <div className="dashboard-shell mx-auto space-y-5">
            <div className="h-10 w-72 animate-pulse rounded-xl bg-slate-200" />
            <div className="h-[340px] animate-pulse rounded-3xl bg-slate-200" />
          </div>
        </main>
      }
    >
      <ResolvedNodePage params={params} />
    </Suspense>
  );
}
