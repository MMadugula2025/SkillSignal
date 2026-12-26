"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "../../lib/supabase/client";
import { AuthShell, PasswordField, RULES, passwordProblem } from "../auth-ui";

export default function Signup() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = name.trim() ? passwordProblem(password, confirm) : "Enter your full name.";
    setError(problem);
    if (problem) return;
    setBusy(true);
    const { data, error } = await createClient().auth.signUp({
      email,
      password,
      options: { data: { full_name: name.trim() }, emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setBusy(false);
    if (error) {
      if (error.status === 429) setError("Too many emails were requested. Wait an hour and try again.");
      else if (error.code === "weak_password") setError(RULES);
      else setError(error.message);
    } else if (data.session) {
      window.location.assign("/dashboard"); // only happens if email confirmation is turned off
    } else {
      setSent(true);
    }
  }

  if (sent) {
    // Same message whether or not the email is taken, so nobody can test which emails have accounts.
    return (
      <AuthShell title="Check your email">
        <p>If <strong>{email}</strong> is new, we sent a link to confirm it. Open it in this browser.</p>
        <p>Already have an account? <Link href="/login">Log in</Link> or <Link href="/forgot-password">reset your password</Link>.</p>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Create account">
      <form onSubmit={submit}>
        <label>
          Full name
          <input value={name} required maxLength={100} autoComplete="name" onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Email
          <input type="email" value={email} required autoComplete="email" onChange={(e) => setEmail(e.target.value)} />
        </label>
        <PasswordField label="Password" value={password} onChange={setPassword} autoComplete="new-password" />
        <p className="meta">{RULES}</p>
        <PasswordField label="Confirm password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
        {error && <p role="alert" className="error">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? "Creating account…" : "Create account"}</button>
      </form>
      <p>Already have an account? <Link href="/login">Log in</Link></p>
    </AuthShell>
  );
}
