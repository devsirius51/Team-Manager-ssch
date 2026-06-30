export function jobApplyPageHref(
  jobId: string,
  profileId: string,
  options?: {
    skill?: string | "all";
    search?: string;
    page?: number;
    pageSize?: number;
  },
): string {
  const params = new URLSearchParams({ profileId });
  if (options?.skill && options.skill !== "all") {
    params.set("skill", options.skill);
  }
  if (options?.search?.trim()) {
    params.set("search", options.search.trim());
  }
  if (options?.page && options.page > 1) {
    params.set("page", String(options.page));
  }
  if (options?.pageSize) {
    params.set("limit", String(options.pageSize));
  }
  return `/jobs/${jobId}/apply?${params.toString()}`;
}
