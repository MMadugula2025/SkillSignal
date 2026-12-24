"use client";

import { useEffect, useState } from "react";

type Job = {
  id: string; company: string; title: string; location: string;
  url: string; categories: string[]; firstSeen: string | null;
};
type Data = { checkedAt: string; failed: string[]; jobs: Job[] };

const INTERESTS = [
  "Software engineering", "Full stack", "Data analytics",
  "Data science", "Data engineering", "AI / ML",
];
const PAGE_SIZE = 25;
const DAY = 24 * 60 * 60 * 1000;

export default function Home() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [page, setPage] = useState(0);

  useEffect(() => {
    // Remembered in this browser until accounts are added.
    try {
      setPicked(JSON.parse(localStorage.getItem("interests") ?? "[]"));
    } catch {}
    fetch("/jobs.json", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setError(true));
  }, []);

  function toggle(name: string) {
    const next = picked.includes(name) ? picked.filter((p) => p !== name) : [...picked, name];
    setPicked(next);
    setPage(0);
    try {
      localStorage.setItem("interests", JSON.stringify(next));
    } catch {}
  }

  const jobs = data?.jobs.filter((j) => j.categories.some((c) => picked.includes(c))) ?? [];
  const pages = Math.max(1, Math.ceil(jobs.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);

  return (
    <main>
      <div className="logo">skillsignal</div>
      <h1>What kind of internship are you <em>looking</em> for?</h1>
      <div className="chips">
        {INTERESTS.map((name) => (
          <button key={name} type="button" aria-pressed={picked.includes(name)} onClick={() => toggle(name)}>
            {name}
          </button>
        ))}
      </div>

      {error && <p>No job data yet. Run <code>npm run jobs</code>, then refresh.</p>}
      {!data && !error && <p>Loading jobs…</p>}
      {data && (
        <>
          <p className="meta" aria-live="polite">
            {picked.length === 0 ? "Pick at least one interest." : `${jobs.length} internships match your interests.`}{" "}
            Last checked {new Date(data.checkedAt).toLocaleString()}.
            {data.failed.length > 0 && ` Could not reach: ${data.failed.join(", ")}.`}
          </p>
          {jobs.length > 0 && (
            <>
              <ul>
                {jobs.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE).map((job) => (
                  <li key={job.id}>
                    <div>
                      <h2>
                        {job.title}
                        {job.firstSeen && Date.now() - Date.parse(job.firstSeen) < DAY && <span className="tag">New</span>}
                      </h2>
                      <div className="meta">{job.company} · {job.location}</div>
                    </div>
                    <a href={job.url} target="_blank" rel="noopener noreferrer">View posting ↗</a>
                  </li>
                ))}
              </ul>
              <div className="pager">
                <button type="button" disabled={current === 0} onClick={() => setPage(current - 1)}>Previous</button>
                <span className="meta">Page {current + 1} of {pages}</span>
                <button type="button" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>Next</button>
              </div>
            </>
          )}
        </>
      )}
    </main>
  );
}
