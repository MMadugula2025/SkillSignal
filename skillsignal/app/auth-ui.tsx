"use client";

import { useState } from "react";
import { Logo } from "./components/Brand";
import SignalNetwork from "./components/SignalNetwork";

export function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="auth-layout">
      <div className="auth-art">
        <SignalNetwork />
        <p>Every skill connects <em>somewhere</em>.</p>
      </div>
      <main className="auth">
        <Logo />
        <h1>{title}</h1>
        {children}
      </main>
    </div>
  );
}

export function PasswordField({ label, value, onChange, autoComplete }: {
  label: string; value: string; onChange: (value: string) => void; autoComplete: string;
}) {
  const [shown, setShown] = useState(false);
  return (
    <div className="field">
      <label>
        {label}
        <input type={shown ? "text" : "password"} value={value} required autoComplete={autoComplete}
          onChange={(e) => onChange(e.target.value)} />
      </label>
      <button type="button" aria-pressed={shown} onClick={() => setShown(!shown)}>
        {shown ? "Hide" : "Show"}
      </button>
    </div>
  );
}

export const RULES = "At least 8 characters, with a lowercase letter, an uppercase letter and a number.";

// Returns a message if the new password is not acceptable, or "" if it is.
export function passwordProblem(password: string, confirm: string) {
  if (password.length < 8 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) return RULES;
  if (password !== confirm) return "The two passwords do not match.";
  return "";
}
