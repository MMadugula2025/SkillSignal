"use client";

import { useEffect, useState } from "react";

type Job = {
  id: string; company: string; title: string; location: string;
  url: string; categories: string[]; firstSeen: string | null;
};
type Data = { checkedAt: string; failed: string[]; interests: string[]; jobs: Job[] };

const PAGE_SIZE = 25;
const DAY = 24 * 60 * 60 * 1000;
// A saved pick is either a category name or "title:" plus typed words.
const TITLE = "title:";

// True if a word in text starts with the query, so "hr" does not match "through".
function startsWord(text: string, query: string) {
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}`, "i").test(text);
}

function matches(job: Job, pick: string) {
  return pick.startsWith(TITLE)
    ? startsWord(job.title, pick.slice(TITLE.length))
    : job.categories.includes(pick);
}

const label = (pick: string) => (pick.startsWith(TITLE) ? `“${pick.slice(TITLE.length)}” in title` : pick);

export default function Home() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState("");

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

  function add(pick: string) {
    if (pick && !picked.includes(pick)) toggle(pick);
    setQuery("");
  }

  const interests = data?.interests ?? [...new Set(data?.jobs.flatMap((j) => j.categories))].sort();
  const typed = query.trim().toLowerCase();
  const categoryHits = typed.length < 2 ? [] : interests.filter((name) => startsWord(name, typed));
  const titleHits = typed.length < 2 ? 0 : (data?.jobs.filter((j) => startsWord(j.title, typed)).length ?? 0);

  const jobs = data?.jobs.filter((j) => picked.some((p) => matches(j, p))) ?? [];
  const pages = Math.max(1, Math.ceil(jobs.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);

  return (
    <main>
      <div className="logo">skillsignal</div>
      <h1>What kind of internship are you <em>looking</em> for?</h1>
      {data && (
        <div className="finder">
          <label>
            Choose from the list
            <select value="" onChange={(e) => add(e.target.value)}>
              <option value="">Select a field…</option>
              {interests.filter((name) => !picked.includes(name)).map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            Or type a job
            <input type="search" value={query} placeholder="e.g. marketing, research, design"
              onChange={(e) => setQuery(e.target.value)} />
          </label>
        </div>
      )}

      <div aria-live="polite">
        {typed.length >= 2 && (categoryHits.length > 0 || titleHits > 0) && (
          <div className="chips">
            {categoryHits.map((name) => (
              <button key={name} type="button" onClick={() => add(name)}>+ {name}</button>
            ))}
            {titleHits > 0 && (
              <button type="button" onClick={() => add(TITLE + typed)}>
                + “{typed}” in job titles ({titleHits})
              </button>
            )}
          </div>
        )}
        {typed.length >= 2 && categoryHits.length === 0 && titleHits === 0 && (
          <p>No match for “{query.trim()}”. Please try again.</p>
        )}
      </div>

      {picked.length > 0 && (
        <div className="chips">
          {picked.map((pick) => (
            <button key={pick} type="button" aria-pressed="true" aria-label={`Remove ${label(pick)}`} onClick={() => toggle(pick)}>
              {label(pick)} ×
            </button>
          ))}
        </div>
      )}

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
