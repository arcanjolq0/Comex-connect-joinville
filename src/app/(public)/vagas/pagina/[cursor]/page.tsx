import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  PublicJobsFallback,
  PublicJobsHeader,
  PublicJobsList,
} from "@/components/public-jobs";
import { normalizeCursor } from "@/lib/pagination";

export default function PaginatedPublicJobsPage({
  params,
}: {
  params: Promise<{ cursor: string }>;
}) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PublicJobsHeader />
      <Suspense fallback={<PublicJobsFallback />}>
        <PaginatedPublicJobs params={params} />
      </Suspense>
    </main>
  );
}

async function PaginatedPublicJobs({
  params,
}: {
  params: Promise<{ cursor: string }>;
}) {
  const cursor = normalizeCursor((await params).cursor);

  if (!cursor) {
    notFound();
  }

  return <PublicJobsList cursor={cursor} />;
}
