import { PublicJobsHeader, PublicJobsList } from "@/components/public-jobs";

export default function PublicJobsPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PublicJobsHeader />
      <PublicJobsList />
    </main>
  );
}
