"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "../../lib/supabase/client";
import { AuthShell, PasswordField } from "../auth-ui";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (window.location.search.includes("error=link")) {
      setError("That email link could not sign you in here. If you were confirming your email, try logging in. For a password reset, request a new link in this browser.");
    }
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await createClient().auth.signInWithPassword({ email, password });
    if (!error) {
      window.location.assign("/dashboard");
      return;
    }
    setBusy(false);
    if (error.code === "invalid_credentials") setError("Email or password is incorrect.");
    else if (error.code === "email_not_confirmed") setError("Please confirm your email first. Check your inbox.");
    else if (error.status === 429) setError("Too many attempts. Wait a few minutes and try again.");
    else setError("Could not log in. Check your connection and try again.");
  }

  return (
    <AuthShell title="Log in">
      <form onSubmit={submit}>
        <label>
          Email
          <input type="email" value={email} required autoComplete="email" onChange={(e) => setEmail(e.target.value)} />
        </label>
        <PasswordField label="Password" value={password} onChange={setPassword} autoComplete="current-password" />
        {error && <p role="alert" className="error">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
      </form>
      <p><Link href="/forgot-password">Forgot password?</Link></p>
      <p>New here? <Link href="/signup">Create an account</Link></p>
    </AuthShell>
  );
}
