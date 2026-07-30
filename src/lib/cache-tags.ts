export const CACHE_TAGS = {
  professionalAreas: "professional-areas",
  publicJobs: "public-jobs",
  publicJobsList: "public-jobs-list",
  skills: "skills",
} as const;

export const publicJobCacheTag = (jobId: string) => `public-job:${jobId}`;
