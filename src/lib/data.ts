import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS, publicJobCacheTag } from "@/lib/cache-tags";
import { getCursorPageArgs, toCursorPage } from "@/lib/pagination";
import { prisma } from "@/lib/prisma";

const PUBLIC_JOBS_PAGE_SIZE = 20;
const PUBLIC_JOBS_CACHE_LIFE = {
  stale: 60,
  revalidate: 60,
  expire: 300,
} as const;

export async function getPublicJobs(cursor?: string) {
  "use cache";
  cacheLife(PUBLIC_JOBS_CACHE_LIFE);
  cacheTag(CACHE_TAGS.publicJobs, CACHE_TAGS.publicJobsList);

  const rows = await prisma.job.findMany({
    where: {
      status: "PUBLISHED",
      deletedAt: null,
      OR: [{ closesAt: null }, { closesAt: { gt: new Date() } }],
      company: {
        approvalStatus: "APPROVED",
        deletedAt: null,
        user: { status: "ACTIVE", deletedAt: null },
      },
    },
    select: {
      id: true,
      title: true,
      description: true,
      location: true,
      workMode: true,
      company: { select: { tradeName: true } },
      area: { select: { name: true } },
      _count: {
        select: { applications: true },
      },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    ...getCursorPageArgs(cursor, PUBLIC_JOBS_PAGE_SIZE),
  });

  return toCursorPage(
    rows.map((job) => ({
      ...job,
      description:
        job.description.length > 240
          ? `${job.description.slice(0, 237)}...`
          : job.description,
    })),
    PUBLIC_JOBS_PAGE_SIZE,
  );
}

export async function getPublicJob(id: string) {
  "use cache";
  cacheLife(PUBLIC_JOBS_CACHE_LIFE);
  cacheTag(CACHE_TAGS.publicJobs, publicJobCacheTag(id));

  return prisma.job.findFirst({
    where: {
      id,
      status: "PUBLISHED",
      deletedAt: null,
      OR: [{ closesAt: null }, { closesAt: { gt: new Date() } }],
      company: {
        approvalStatus: "APPROVED",
        deletedAt: null,
        user: { status: "ACTIVE", deletedAt: null },
      },
    },
    select: {
      id: true,
      title: true,
      description: true,
      requirements: true,
      responsibilities: true,
      benefits: true,
      location: true,
      workMode: true,
      workload: true,
      salaryRange: true,
      closesAt: true,
      company: { select: { tradeName: true } },
      area: { select: { name: true } },
    },
  });
}

export async function getProfessionalAreas() {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.professionalAreas);

  return prisma.professionalArea.findMany({
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}

export async function getSkills() {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.skills);

  return prisma.skill.findMany({
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}
