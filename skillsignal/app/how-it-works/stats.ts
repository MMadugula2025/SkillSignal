export type Stats = { jobs: number; companies: number; checked: string; fields: [string, number][] };

type Data = { checkedAt: string; jobs: { company: string; categories: string[] }[] };

// Only these totals reach the page. The job list itself still needs a log in.
export function summarize(data: Data): Stats | null {
  if (!data.jobs?.length) return null;
  const counts = new Map<string, number>();
  data.jobs.forEach((j) => j.categories.forEach((c) => counts.set(c, (counts.get(c) ?? 0) + 1)));
  counts.delete("Other");
  return {
    jobs: data.jobs.length,
    companies: new Set(data.jobs.map((j) => j.company.toLowerCase())).size,
    checked: new Date(data.checkedAt).toLocaleDateString("en-US", { dateStyle: "medium" }),
    fields: [...counts].sort((a, b) => b[1] - a[1]).slice(0, 6),
  };
}
