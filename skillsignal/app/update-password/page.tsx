"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "../../lib/supabase/client";
import { AuthShell, PasswordField, RULES, passwordProblem } from "../auth-ui";

export default function UpdatePassword() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = passwordProblem(password, confirm);
    setError(problem);
    if (problem) return;
    setBusy(true);
    const { error } = await createClient().auth.updateUser({ password });
    setBusy(false);
    if (!error) setDone(true);
    else if (error.code === "same_password") setError("Choose a password you have not used before.");
    else setError("Could not update the password. Request a new reset link and try again.");
  }

  return (
    <AuthShell title="New password">
      {done ? (
        <p role="status">Your password was changed.</p>
      ) : (
        <form onSubmit={submit}>
          <PasswordField label="New password" value={password} onChange={setPassword} autoComplete="new-password" />
          <p className="meta">{RULES}</p>
          <PasswordField label="Confirm new password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
          {error && <p role="alert" className="error">{error}</p>}
          <button className="primary" disabled={busy}>{busy ? "Saving…" : "Save password"}</button>
        </form>
      )}
      <p><Link href="/dashboard">Go to your jobs</Link></p>
    </AuthShell>
  );
}
