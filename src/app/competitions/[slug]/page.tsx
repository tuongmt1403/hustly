import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getCompetitionBySlug } from "@/lib/mock-data";
import { CompetitionDetailClient } from "@/components/CompetitionDetailClient";
import { getPublishedCompetitionBySlug } from "@/lib/published-competitions";

export default async function CompetitionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const competition =
    (await getPublishedCompetitionBySlug(slug)) ?? getCompetitionBySlug(slug);
  if (!competition) {
    notFound();
  }

  return (
    <Suspense
      fallback={
        <div className="dark-surface min-h-screen bg-[#14161A] px-4 py-8 text-white sm:px-6">
          <div className="mx-auto max-w-[1200px] space-y-6">
            <div className="h-5 w-40 rounded-lg bg-[#1B1E26]" />
            <div className="h-44 rounded-2xl bg-[#1B1E26]" />
            <div className="h-12 rounded-xl bg-[#1B1E26]" />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="h-80 rounded-2xl bg-[#1B1E26] lg:col-span-5" />
              <div className="h-80 rounded-2xl bg-[#1B1E26] lg:col-span-7" />
            </div>
          </div>
        </div>
      }
    >
      <CompetitionDetailClient competition={competition} />
    </Suspense>
  );
}
