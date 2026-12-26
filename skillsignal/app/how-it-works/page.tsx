"use client";

import Link from "next/link";
import { useState } from "react";
import { Footer, SiteNav } from "../components/Brand";
import Reveal from "../components/Reveal";
import SignalNetwork from "../components/SignalNetwork";

// Illustrations only: which skills often go with which field.
const MAP: Record<string, string[]> = {
  "Data analytics": ["SQL", "Excel", "Statistics"],
  Marketing: ["Writing", "Research", "Social media"],
  Design: ["Figma", "Research", "Prototyping"],
  Finance: ["Excel", "Statistics", "Accounting"],
};
const SKILLS = [...new Set(Object.values(MAP).flat())];

const STEPS = [
  ["Collect", "Internship postings are read from public company job boards."],
  ["Match", "You choose fields, job words and locations. The list narrows to fit."],
  ["Apply", "See when each job was posted, then open the original posting."],
];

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

export default function HowItWorks() {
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
        <ol className="steps">
          {STEPS.map(([title, text], i) => (
            <li key={title}>
              <Reveal delay={i * 140}>
                <span className="step-number">0{i + 1}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <section className="section split">
        <Reveal>
          <h2>Skills connect to <em>more</em> than one path</h2>
          <p>Hover or select a field to see skills that often go with it.</p>
          <p className="meta">An illustration, not an analysis of you or of any posting.</p>
        </Reveal>
        <Reveal delay={150}><SkillMap /></Reveal>
      </section>

      <section className="section split reverse">
        <Reveal>
          <h2>Coming next: answers that <em>show their work</em></h2>
          <p>The plan is to say whether you seem eligible, quote the sentence behind that answer, and publish how often it is right.</p>
          <p className="meta">Not built yet.</p>
        </Reveal>
        <Reveal delay={150}>
          <blockquote className="evidence">
            <p>“Candidates must be graduating between December 2027 and June 2028.”</p>
            <footer>Example of the evidence a result would show</footer>
          </blockquote>
        </Reveal>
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
