"use client";

import { useEffect, useState } from "react";
import { createClient } from "../../lib/supabase/client";
import { ALL_SKILLS, findSkills } from "./skills";

// Reads the PDF inside the browser. The file is never uploaded or saved.
async function readPdf(file: File) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc =
    new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
  try {
    const doc = await task.promise;
    let text = "";
    for (let n = 1; n <= Math.min(doc.numPages, 5); n++) {
      const { items } = await (await doc.getPage(n)).getTextContent();
      text += items.map((i) => ("str" in i ? i.str + (i.hasEOL ? "\n" : "") : "")).join("") + "\n";
    }
    return text;
  } finally {
    await task.destroy();
  }
}

export default function ResumeSkills() {
  const [userId, setUserId] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [pasted, setPasted] = useState("");
  const [fileName, setFileName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [typed, setTyped] = useState("");

  // Skills on our list that fit what is typed. Ones that start with it come first.
  const query = typed.trim().toLowerCase();
  const matches = query
    ? ALL_SKILLS.filter((s) => !skills.includes(s) && s.toLowerCase().includes(query))
        .sort((a, b) => Number(b.toLowerCase().startsWith(query)) - Number(a.toLowerCase().startsWith(query)))
        .slice(0, 6)
    : [];

  function add(skill: string) {
    setSkills((list) => ALL_SKILLS.filter((s) => s === skill || list.includes(s)));
    setTyped("");
    setMessage("Press Save skills to keep this change.");
  }

  useEffect(() => {
    createClient().from("profiles").select("id, skills, resume_name").single().then(({ data, error }) => {
      if (error || !data) setError("Could not load your skills. Refresh to try again.");
      else {
        setUserId(data.id);
        setSkills(data.skills);
        setFileName(data.resume_name ?? "");
      }
    });
  }, []);

  // Add what was found to the list, for the user to check before saving.
  function read(text: string) {
    const found = findSkills(text);
    setSkills((list) => ALL_SKILLS.filter((s) => list.includes(s) || found.includes(s)));
    setError("");
    setMessage(found.length
      ? `Found ${found.length} skills. Check the list, then press Save skills.`
      : "No skills from our list were found. You can add them yourself below.");
  }

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setMessage("");
    if (file.size > 5 * 1024 * 1024) return setError("That file is over 5 MB. Choose a smaller PDF.");
    setBusy(true);
    try {
      const text = await readPdf(file);
      if (text.trim().length < 30) {
        setError("We could not read any text. It may be a scanned picture. Paste the text below instead.");
      } else {
        read(text);
        const name = file.name.slice(0, 200);
        const { error } = await createClient().from("profiles").update({ resume_name: name }).eq("id", userId);
        if (error) setError("Your skills were found, but the file name could not be remembered.");
        else setFileName(name);
      }
    } catch {
      setError("We could not read this PDF. Paste the text below instead.");
    }
    setBusy(false);
  }

  function remove(skill: string) {
    setSkills(skills.filter((s) => s !== skill));
    setMessage("Press Save skills to keep this change.");
  }

  async function save() {
    const { error } = await createClient().from("profiles").update({ skills }).eq("id", userId);
    setError(error ? "Your skills could not be saved. Try again." : "");
    setMessage(error ? "" : "Skills saved.");
  }

  return (
    <section>
      <h2>Resume and skills</h2>
      <p className="meta">Your resume is read on your own computer. We never store the file, only your saved skills and the file’s name.</p>
      <label>
        Upload your resume (PDF)
        <input type="file" accept="application/pdf,.pdf" onChange={upload}
          onClick={(e) => { e.currentTarget.value = ""; }} // so the same file can be chosen again
          disabled={busy || !userId} />
      </label>
      {fileName && (
        <p className="meta" role="status">
          Last uploaded: <strong>{fileName}</strong>. We only remember its name. The resume itself is not
          stored, so the box above may say “No file chosen”.
        </p>
      )}
      <details>
        <summary>Or paste your resume text</summary>
        <label>
          Resume text
          <textarea rows={6} value={pasted} onChange={(e) => setPasted(e.target.value)} />
        </label>
        <button type="button" disabled={!pasted.trim()} onClick={() => read(pasted)}>Find skills</button>
      </details>
      {busy && <p className="meta" role="status">Reading your resume…</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {skills.length > 0 && (
        <div className="chips">
          {skills.map((s) => (
            <button key={s} type="button" aria-label={`Remove ${s}`} onClick={() => remove(s)}>{s} ×</button>
          ))}
        </div>
      )}
      <label>
        Type a skill we missed
        <input value={typed} placeholder="e.g. Tableau" autoComplete="off"
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            if (matches[0]) add(matches[0]);
          }} />
      </label>
      {matches.length > 0 && (
        <div className="chips suggestions">
          {matches.map((s) => <button key={s} type="button" onClick={() => add(s)}>+ {s}</button>)}
        </div>
      )}
      {query && matches.length === 0 && (
        <p className="meta" role="status">No other skill like that is on our list.</p>
      )}
      <label>
        Or choose from the list
        <select value="" onChange={(e) => add(e.target.value)}>
          <option value="">Select a skill…</option>
          {ALL_SKILLS.filter((s) => !skills.includes(s)).map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
      <div>
        <button type="button" className="primary" disabled={!userId || busy} onClick={save}>Save skills</button>
        <span role="status" className="meta saved">{message}</span>
      </div>
    </section>
  );
}
