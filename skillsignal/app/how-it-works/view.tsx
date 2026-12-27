"use client";

import Link from "next/link";
import { useState } from "react";
import { Footer, SiteNav } from "../components/Brand";
import Reveal from "../components/Reveal";
import SignalNetwork from "../components/SignalNetwork";
import { findSkills } from "../components/skills";
import type { Stats } from "./stats";

// Illustrations only: which skills often go with which field.
const MAP: Record<string, string[]> = {
  "Data analytics": ["SQL", "Excel", "Statistics"],
  Marketing: ["Writing", "Research", "Social media"],
  Design: ["Figma", "Research", "Prototyping"],
  Finance: ["Excel", "Statistics", "Accounting"],
};
const SKILLS = [...new Set(Object.values(MAP).flat())];

const STEPS = [
  ["Collect", "Internship postings are read from public company job boards and the SimplifyJobs list."],
  ["Narrow", "Choose fields from the list or type a job, then filter by location."],
  ["Apply", "See the date on each job, then open the original posting."],
];

const FEATURES = [
  ["Resume skills", "Upload a PDF or paste your text, check the skills found, and save them. We never store the resume itself."],
  ["Skills on jobs", "Jobs show which of your saved skills the posting mentions. Some postings have no skill info."],
  ["Favorites", "Press the heart on a job to keep it on your Favorites page."],
  ["Profile", "Keep your name, school and graduation date in one place."],
  ["Your account", "Change your password, or delete your account and its data."],
];

function Cards({ items, level }: { items: string[][]; level?: boolean }) {
  return (
    <ol className={level ? "steps level" : "steps"}>
      {items.map(([title, text], i) => (
        <li key={title}>
          <Reveal delay={i * 140}>
            <span className="step-number">0{i + 1}</span>
            <h3>{title}</h3>
            <p>{text}</p>
          </Reveal>
        </li>
      ))}
    </ol>
  );
}

function SkillMap() {
  const fields = Object.keys(MAP);
  const [field, setField] = useState(fields[0]);
  const y = (i: number, n: number) => 30 + (i * 300) / (n - 1);
  return (
    <div className="skillmap">
      <div className="tabs" role="group" aria-label="Choose a field">
        {fields.map((f) => (
          <button key={f} type="button" aria-pressed={f === field} onClick={() => setField(f)}
            onMouseEnter={() => setField(f)}>{f}</button>
        ))}
      </div>
      <svg viewBox="0 0 520 360" role="img" aria-label={`${field} often uses ${MAP[field].join(", ")}`}>
        {SKILLS.map((s, i) => (
          <path key={s} className={MAP[field].includes(s) ? "edge on" : "edge"}
            d={`M20 180 C200 180 200 ${y(i, SKILLS.length)} 370 ${y(i, SKILLS.length)}`} />
        ))}
        <circle cx="20" cy="180" r="11" className="node on" />
        {SKILLS.map((s, i) => (
          <g key={s} className={MAP[field].includes(s) ? "on" : ""}>
            <circle cx="370" cy={y(i, SKILLS.length)} r="6" className="node" />
            <text x="386" y={y(i, SKILLS.length) + 5}>{s}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

// The same word matching the site uses, shown on a made-up posting.
const SAMPLE = "We are looking for an intern who can write SQL, build Tableau dashboards, " +
  "clean data in Python and Excel, and share findings in PowerPoint. " +
  "You will also mock up screens in Figma and automate reports with Java.";
const TRY = ["Python", "Java", "SQL", "Excel", "Tableau", "Figma", "PowerPoint"];

function Matcher() {
  const [mine, setMine] = useState(["Python", "SQL"]);
  const found = findSkills(SAMPLE);
  const have = found.filter((s) => mine.includes(s));
  const other = found.filter((s) => !mine.includes(s));
  const words = new RegExp(`\\b(${found.join("|")})\\b`);
  return (
    <div className="matcher">
      <div className="tabs" role="group" aria-label="Choose your skills">
        {TRY.map((s) => (
          <button key={s} type="button" aria-pressed={mine.includes(s)}
            onClick={() => setMine(mine.includes(s) ? mine.filter((m) => m !== s) : [...mine, s])}>{s}</button>
        ))}
      </div>
      <blockquote className="evidence">
        <p>
          {SAMPLE.split(words).map((part, i) =>
            found.includes(part) ? <mark key={i} className={mine.includes(part) ? "on" : ""}>{part}</mark> : part)}
        </p>
        <footer>Example posting</footer>
      </blockquote>
      <p className="have" aria-live="polite">Your skills mentioned: {have.join(", ") || "none yet"}</p>
      <p className="meta">Also mentions: {other.join(", ") || "nothing else"}</p>
    </div>
  );
}

function Flow() {
  const box = (title: string, text: string) => (
    <div className="flow-box"><strong>{title}</strong><span>{text}</span></div>
  );
  return (
    <div className="flow">
      <div>{box("Company job boards", "Public postings")}{box("SimplifyJobs list", "Public internship list")}</div>
      <i aria-hidden="true" />
      <div>{box("Collector", "Gathers jobs and finds skill words")}</div>
      <i aria-hidden="true" />
      <div>{box("Your job list", "Filtered by field and location")}</div>
      <i aria-hidden="true" className="back" />
      <div>{box("Your resume skills", "The ones you checked and saved")}</div>
    </div>
  );
}

function Numbers({ stats }: { stats: Stats }) {
  return (
    <section className="section">
      <Reveal>
        <h2>The list <em>right now</em></h2>
        <p className="meta">Last checked {stats.checked}</p>
        <div className="totals">
          <p><strong>{stats.jobs.toLocaleString("en-US")}</strong>internships</p>
          <p><strong>{stats.companies.toLocaleString("en-US")}</strong>companies</p>
        </div>
        <figure className="chart">
          <figcaption>Biggest fields <span className="meta">(a job can count in two)</span></figcaption>
          {stats.fields.map(([name, n]) => (
            <div className="bar" key={name}>
              <span>{name}</span>
              <i><b style={{ width: `${(n / stats.fields[0][1]) * 100}%` }} /></i>
              <span>{n.toLocaleString("en-US")}</span>
            </div>
          ))}
        </figure>
      </Reveal>
    </section>
  );
}

export default function HowItWorks({ stats }: { stats: Stats | null }) {
  return (
    <>
      <SiteNav />
      <header className="hero short">
        <SignalNetwork labels={false} />
        <div className="hero-text">
          <h1><span>How it works.</span> <span className="glow">Three <em>simple</em> steps.</span></h1>
          <p>What SkillSignal does with internship postings, and what you do with the list.</p>
          <div className="actions">
            <Link href="/login" className="button primary">Get started →</Link>
          </div>
        </div>
      </header>

      <section className="section">
        <Reveal><h2>From scattered pages to <em>one</em> list</h2></Reveal>
        <Cards items={STEPS} />
      </section>

      <section className="section">
        <Reveal>
          <h2>Where your matches <em>come from</em></h2>
          <Flow />
        </Reveal>
      </section>

      {stats && <Numbers stats={stats} />}

      <section className="section split reverse">
        <Reveal>
          <h2>Try the <em>skill match</em></h2>
          <p>Turn skills on and off and watch what the posting highlights.</p>
          <p className="meta">It matches words. It does not decide whether you are qualified.</p>
        </Reveal>
        <Reveal delay={150}><Matcher /></Reveal>
      </section>

      <section className="section split">
        <Reveal>
          <h2>Skills connect to <em>more</em> than one path</h2>
          <p>Hover or select a field to see skills that often go with it.</p>
          <p className="meta">An illustration, not an analysis of you or of any posting.</p>
        </Reveal>
        <Reveal delay={150}><SkillMap /></Reveal>
      </section>

      <section className="section">
        <Reveal><h2>What you can <em>do</em></h2></Reveal>
        <Cards items={FEATURES} level />
      </section>

      <section className="section closing">
        <Reveal>
          <h2>Start with what you <em>want</em> to do.</h2>
          <Link href="/login" className="button primary">Get started →</Link>
        </Reveal>
      </section>
      <Footer />
    </>
  );
}
