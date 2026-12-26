// Bar chart of the matching internships, counted by field.
export default function FieldChart({ jobs }: { jobs: { categories: string[] }[] }) {
  const counts = new Map<string, number>();
  jobs.forEach((j) => j.categories.forEach((c) => counts.set(c, (counts.get(c) ?? 0) + 1)));
  const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 6);
  if (top.length === 0) return null;
  return (
    <figure className="chart">
      <figcaption>Your matches by field <span className="meta">(a job can count in two)</span></figcaption>
      {top.map(([name, n]) => (
        <div className="bar" key={name}>
          <span>{name}</span>
          <i><b style={{ width: `${(n / top[0][1]) * 100}%` }} /></i>
          <span>{n}</span>
        </div>
      ))}
    </figure>
  );
}
