export type Job = {
  id: string; company: string; title: string; location: string; url: string;
  posted?: string | null; firstSeen?: string | null; dateFrom?: "company" | "list";
  skills?: string[];
};

const DAY = 24 * 60 * 60 * 1000;

// Short names some postings use, written out so that typing "New York" finds "NYC".
const FULL_NAMES: Record<string, string> = {
  NYC: "New York, NY", SF: "San Francisco, CA", LA: "Los Angeles, CA",
};

// One posting can list many cities, such as "Dallas, TX; NYC". Give them back one by one.
export function placesOf(location: string) {
  return location.split(/[;|]/).map((p) => p.trim()).filter(Boolean).map((p) => FULL_NAMES[p] ?? p);
}

// Show a few cities, then count the rest.
function shortPlaces(location: string) {
  const all = placesOf(location);
  return all.length > 3 ? `${all.slice(0, 3).join("; ")} +${all.length - 3} more` : all.join("; ");
}

function formatDate(value?: string | null) {
  return value
    ? new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
    : "Not listed";
}

// One job in a list, with its heart button.
export default function JobRow({ job, liked, onToggle, mine = [] }: {
  job: Job; liked: boolean; onToggle: () => void; mine?: string[];
}) {
  const have = job.skills?.filter((s) => mine.includes(s)) ?? [];
  const other = job.skills?.filter((s) => !mine.includes(s)) ?? [];
  return (
    <li>
      <div className="meta date">{job.dateFrom === "list" ? "Added to list" : "Posted"}<br />{formatDate(job.posted)}</div>
      <div className="info">
        <h2>
          {job.title}
          {job.firstSeen && Date.now() - Date.parse(job.firstSeen) < DAY && <span className="tag">New</span>}
        </h2>
        <div className="meta" title={placesOf(job.location).join("; ")}>
          {job.company} · {shortPlaces(job.location)}
        </div>
        {mine.length > 0 && have.length + other.length > 0 && (
          <div className="meta skills">
            {have.length > 0 && <span className="have">Your skills mentioned: {have.join(", ")}</span>}
            {other.length > 0 && <span>Also mentions: {other.join(", ")}</span>}
          </div>
        )}
      </div>
      <button type="button" className="heart" aria-pressed={liked} onClick={onToggle}
        aria-label={`${liked ? "Remove" : "Add"} ${job.title} at ${job.company} ${liked ? "from" : "to"} favorites`}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 20s-7.5-4.6-9.2-9.1C1.6 7.6 3.7 4.5 7 4.5c2 0 3.7 1.1 5 3 1.3-1.9 3-3 5-3 3.3 0 5.4 3.1 4.2 6.4C19.5 15.4 12 20 12 20z" />
        </svg>
      </button>
      <a href={job.url} target="_blank" rel="noopener noreferrer">View posting ↗</a>
    </li>
  );
}
