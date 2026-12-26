"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "../../lib/supabase/client";
import { AuthShell } from "../auth-ui";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/update-password`,
    });
    setBusy(false);
    if (!error) setSent(true);
    else if (error.status === 429) setError("Too many emails were requested. Wait an hour and try again.");
    else setError("Could not send the email. Try again.");
  }

  return (
    <AuthShell title="Reset password">
      {sent ? (
        <p role="status">If an account exists for <strong>{email}</strong>, we sent a reset link. Open it in this browser.</p>
      ) : (
        <form onSubmit={submit}>
          <label>
            Email
            <input type="email" value={email} required autoComplete="email" onChange={(e) => setEmail(e.target.value)} />
          </label>
          {error && <p role="alert" className="error">{error}</p>}
          <button className="primary" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
        </form>
      )}
      <p><Link href="/login">Back to log in</Link></p>
    </AuthShell>
  );
}
