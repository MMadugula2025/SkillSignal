"use client";

import { useEffect, useState } from "react";
import { createClient } from "../../lib/supabase/client";
import { Footer, Logo } from "../components/Brand";
import FieldChart from "../components/FieldChart";

type Job = {
  id: string; company: string; title: string; location: string;
  url: string; categories: string[]; firstSeen: string | null; posted?: string | null;
};
type Profile = { id: string; full_name: string; interests: string[]; locations: string[] };
type Data = { checkedAt: string; failed: string[]; interests: string[]; jobs: Job[] };

const PAGE_SIZE = 25;
const DAY = 24 * 60 * 60 * 1000;
// A saved pick is either a category name or "title:" plus typed words.
const TITLE = "title:";
const REFRESH = 30 * 1000;

function formatDate(value?: string | null) {
  return value
    ? new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
    : "Not listed";
}

// True if a word in text starts with the query, so "hr" does not match "through".
function startsWord(text: string, query: string) {
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}`, "i").test(text);
}

// Short names some postings use, written out so that typing "New York" finds "NYC".
const FULL_NAMES: Record<string, string> = {
  NYC: "New York, NY", SF: "San Francisco, CA", LA: "Los Angeles, CA",
};

// One posting can list many cities, such as "Dallas, TX; NYC". Give them back one by one.
function placesOf(location: string) {
  return location.split(/[;|]/).map((p) => p.trim()).filter(Boolean).map((p) => FULL_NAMES[p] ?? p);
}

// Show a few cities, then count the rest.
function shortPlaces(location: string) {
  const all = placesOf(location);
  return all.length > 3 ? `${all.slice(0, 3).join("; ")} +${all.length - 3} more` : all.join("; ");
}

const inPlace = (location: string, query: string) => placesOf(location).some((p) => startsWord(p, query));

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
  const [places, setPlaces] = useState<string[]>([]);
  const [placeQuery, setPlaceQuery] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [accountError, setAccountError] = useState("");

  useEffect(() => {
    // Database rules return only the signed-in user's own row.
    const supabase = createClient();
    supabase.from("profiles").select("id, full_name, interests, locations").single().then(({ data, error }) => {
      if (error) {
        setAccountError("Could not load your profile. Check that supabase/schema.sql was run.");
        return;
      }
      setProfile(data);
      setPicked(data.interests);
      setPlaces(data.locations);
    });
    // If the login ends (log out in another tab, or an expired session), go to the login screen.
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") window.location.assign("/login");
    });
    // Read the job list now, then every 30 seconds. A failed read keeps the old list.
    const load = () =>
      fetch("/jobs.json", { cache: "no-store" })
        .then((r) => {
          if (r.redirected) window.location.assign("/login");
          return r.ok && !r.redirected ? r.json() : Promise.reject();
        })
        .then((next) => { setData(next); setError(false); })
        .catch(() => setError(true));
    load();
    const timer = setInterval(load, REFRESH);
    return () => {
      clearInterval(timer);
      listener.subscription.unsubscribe();
    };
  }, []);

  async function save(changes: Partial<Profile>) {
    if (!profile) return;
    const { error } = await createClient().from("profiles").update(changes).eq("id", profile.id);
    setAccountError(error ? "Your choice could not be saved. Check your connection." : "");
  }

  async function logOut() {
    const { error } = await createClient().auth.signOut();
    if (error) setAccountError("Could not log out. Try again.");
    else window.location.assign("/login");
  }

  function toggle(name: string) {
    const next = picked.includes(name) ? picked.filter((p) => p !== name) : [...picked, name];
    setPicked(next);
    setPage(0);
    save({ interests: next });
  }

  function add(pick: string) {
    if (pick && !picked.includes(pick)) toggle(pick);
    setQuery("");
  }

  function togglePlace(place: string) {
    const next = places.includes(place) ? places.filter((p) => p !== place) : [...places, place];
    setPlaces(next);
    setPlaceQuery("");
    setPage(0);
    save({ locations: next });
  }

  const placeTyped = placeQuery.trim().toLowerCase();
  const placeHits = placeTyped.length < 2 ? [] :
    [...new Set(data?.jobs.flatMap((j) => placesOf(j.location)))]
      .filter((l) => startsWord(l, placeTyped) && !places.includes(l))
      .sort()
      .slice(0, 10);
  const placeKnown = data?.jobs.some((j) => inPlace(j.location, placeTyped));

  const interests = data?.interests ?? [...new Set(data?.jobs.flatMap((j) => j.categories))].sort();
  const typed = query.trim().toLowerCase();
  const categoryHits = typed.length < 2 ? [] : interests.filter((name) => startsWord(name, typed));
  const titleHits = typed.length < 2 ? 0 : (data?.jobs.filter((j) => startsWord(j.title, typed)).length ?? 0);

  // A job must match an interest and, if any location is chosen, a location too.
  const jobs = data?.jobs.filter((j) =>
    picked.some((p) => matches(j, p)) &&
    (places.length === 0 || places.some((p) => inPlace(j.location, p)))) ?? [];
  jobs.sort((a, b) => Date.parse(b.posted ?? "1970-01-01") - Date.parse(a.posted ?? "1970-01-01"));
  const pages = Math.max(1, Math.ceil(jobs.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);

  return (
    <>
      <nav className="nav">
        <Logo />
        <div>
          <span className="meta">{profile?.full_name} </span>
          <button type="button" onClick={logOut}>Log out</button>
        </div>
      </nav>
      <main className="dashboard">
      {accountError && <p role="alert" className="error">{accountError}</p>}
      <h1>What kind of internship are you <em>looking</em> for?</h1>
      {data && profile && (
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

      {data && profile && (
        <div className="finder">
          <label>
            Location
            <input type="search" value={placeQuery} placeholder="e.g. Austin, New York, Remote"
              onChange={(e) => setPlaceQuery(e.target.value)} />
          </label>
        </div>
      )}
      <div aria-live="polite">
        {placeHits.length > 0 && (
          <div className="chips">
            {placeHits.map((l) => (
              <button key={l} type="button" onClick={() => togglePlace(l)}>+ {l}</button>
            ))}
          </div>
        )}
        {placeTyped.length >= 2 && !placeKnown && (
          <p>No match for “{placeQuery.trim()}”. Please try again.</p>
        )}
      </div>
      {places.length > 0 && (
        <div className="chips">
          {places.map((p) => (
            <button key={p} type="button" aria-pressed="true" aria-label={`Remove ${p}`} onClick={() => togglePlace(p)}>
              {p} ×
            </button>
          ))}
        </div>
      )}

      {error && !data && <p>No job data yet. Run <code>npm run jobs</code>, then refresh.</p>}
      {!data && !error && (
        <div className="skeleton" role="status" aria-label="Loading jobs"><div /><div /><div /></div>
      )}
      {data && (
        <>
          <p className="meta" aria-live="polite">
            {picked.length === 0 ? "Pick at least one interest." : `${jobs.length} internships match your choices.`}{" "}
            Last checked {new Date(data.checkedAt).toLocaleString()}.
            {data.failed.length > 0 && ` Could not reach: ${data.failed.join(", ")}.`}
          </p>
          {picked.length > 0 && jobs.length === 0 && (
            <div className="empty">
              <svg viewBox="0 0 120 70" aria-hidden="true">
                <path d="M15 50 45 20 75 45" fill="none" /><path d="M75 45 105 18" fill="none" strokeDasharray="4 5" />
                <circle cx="15" cy="50" r="5" /><circle cx="45" cy="20" r="5" /><circle cx="75" cy="45" r="5" />
                <circle cx="105" cy="18" r="5" fill="none" />
              </svg>
              <p>No signal yet. Try another field, or remove a location.</p>
            </div>
          )}
          {jobs.length > 0 && (
            <>
              <FieldChart jobs={jobs} />
              <ul className="jobs">
                {jobs.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE).map((job) => (
                  <li key={job.id}>
                    <div className="meta date">Posted<br />{formatDate(job.posted)}</div>
                    <div className="info">
                      <h2>
                        {job.title}
                        {job.firstSeen && Date.now() - Date.parse(job.firstSeen) < DAY && <span className="tag">New</span>}
                      </h2>
                      <div className="meta" title={placesOf(job.location).join("; ")}>
                        {job.company} · {shortPlaces(job.location)}
                      </div>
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
      <Footer />
    </>
  );
}
