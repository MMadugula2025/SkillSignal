"use client";

import { useState } from "react";
import { createClient } from "../../lib/supabase/client";

export default function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove(e: React.FormEvent) {
    e.preventDefault();
    if (typed !== "DELETE") return;
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { error } = await supabase.rpc("delete_my_account");
    if (error) {
      setError("Your account could not be deleted. Try again.");
      setBusy(false);
      return;
    }
    await supabase.auth.signOut({ scope: "local" });
    window.location.assign("/");
  }

  if (!open) {
    return (
      <div className="delete-account">
        <button type="button" className="primary" onClick={() => setOpen(true)}>Delete account</button>
      </div>
    );
  }
  return (
    <form className="delete-account" onSubmit={remove}>
      <p className="meta">
        This permanently deletes your account, profile, skills and favorites. It cannot be undone.
      </p>
      <label>
        Type DELETE to confirm
        <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
      </label>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="account-actions">
        <button type="submit" className="primary" disabled={typed !== "DELETE" || busy}>
          Delete my account
        </button>
        <button type="button" onClick={() => { setOpen(false); setTyped(""); setError(""); }}>Cancel</button>
      </div>
    </form>
  );
}
