"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "../../lib/supabase/client";
import AppNav, { logOut } from "../components/AppNav";
import { Footer } from "../components/Brand";
import ResumeSkills from "../components/ResumeSkills";
import DeleteAccount from "../components/DeleteAccount";

type Form = {
  first_name: string; last_name: string; university: string; major: string;
  grad_month: string; grad_year: string;
};

const MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];
const YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 10 }, (_, i) => YEAR - 1 + i);

export default function Profile() {
  const [form, setForm] = useState<Form | null>(null);
  const [account, setAccount] = useState({ id: "", email: "", joined: "" });
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    Promise.all([
      supabase.from("profiles")
        .select("id, full_name, first_name, last_name, university, major, grad_month, grad_year, created_at").single(),
      supabase.auth.getUser(),
    ]).then(([{ data, error }, { data: auth }]) => {
      if (error || !data) {
        setError("Could not load your profile. Refresh to try again.");
        return;
      }
      // Accounts made earlier only have one full name, so suggest a split to check and save.
      const [first = "", ...rest] = (data.full_name ?? "").split(" ");
      const unsplit = !data.first_name && !data.last_name;
      setForm({
        first_name: unsplit ? first : data.first_name,
        last_name: unsplit ? rest.join(" ") : data.last_name,
        university: data.university, major: data.major,
        grad_month: String(data.grad_month ?? ""), grad_year: String(data.grad_year ?? ""),
      });
      setName(data.full_name);
      setAccount({ id: data.id, email: auth.user?.email ?? "", joined: data.created_at });
    });
  }, []);

  function change(key: keyof Form, value: string) {
    setForm({ ...form!, [key]: value });
    setMessage("");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    const first_name = form!.first_name.trim(), last_name = form!.last_name.trim();
    const full_name = `${first_name} ${last_name}`.trim().slice(0, 100);
    const { error } = await createClient().from("profiles").update({
      first_name, last_name, full_name,
      university: form!.university.trim(), major: form!.major.trim(),
      grad_month: Number(form!.grad_month) || null, grad_year: Number(form!.grad_year) || null,
    }).eq("id", account.id);
    setBusy(false);
    if (error) setError("Your profile could not be saved. Try again.");
    else {
      setName(full_name);
      setMessage("Saved.");
    }
  }

  const text = (key: keyof Form, label: string, max: number, auto: string, required = false) => (
    <label>
      {label}
      <input value={form![key]} maxLength={max} autoComplete={auto} required={required}
        onChange={(e) => change(key, e.target.value)} />
    </label>
  );

  return (
    <>
      <AppNav name={name} />
      <main className="dashboard profile">
        <h1>Your <em>profile</em></h1>
        {error && <p role="alert" className="error">{error}</p>}
        {!form && !error && <div className="skeleton" role="status" aria-label="Loading profile"><div /><div /></div>}
        {form && (
          <>
            <form onSubmit={save}>
              <section>
                <h2>About you</h2>
                <div className="pair">
                  {text("first_name", "First name", 50, "given-name", true)}
                  {text("last_name", "Last name", 50, "family-name", true)}
                </div>
                <label>Email<input value={account.email} readOnly /></label>
              </section>
              <section>
                <h2>School</h2>
                {text("university", "University", 100, "organization")}
                {text("major", "Major", 100, "off")}
                <div className="pair">
                  <label>
                    Graduation month
                    <select value={form.grad_month} onChange={(e) => change("grad_month", e.target.value)}>
                      <option value="">Select…</option>
                      {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                    </select>
                  </label>
                  <label>
                    Graduation year
                    <select value={form.grad_year} onChange={(e) => change("grad_year", e.target.value)}>
                      <option value="">Select…</option>
                      {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                    </select>
                  </label>
                </div>
              </section>
              <div>
                <button type="submit" className="primary" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
                <span role="status" className="meta saved">{message}</span>
              </div>
            </form>
            <ResumeSkills />
            <section>
              <h2>Account</h2>
              <p className="meta">
                Joined {new Date(account.joined).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}
              </p>
              <div className="account-actions">
                <Link href="/update-password" className="button">Change password</Link>
                <button type="button" onClick={logOut}>Log out</button>
              </div>
              <DeleteAccount />
            </section>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
