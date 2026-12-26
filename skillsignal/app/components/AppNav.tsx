"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "../../lib/supabase/client";
import { Logo } from "./Brand";

export async function logOut() {
  const { error } = await createClient().auth.signOut();
  if (error) window.alert("Could not log out. Try again.");
  else window.location.assign("/login");
}

// The top bar for signed-in pages. Pressing your name opens your profile.
export default function AppNav({ name }: { name?: string }) {
  const [saved, setSaved] = useState("");

  useEffect(() => {
    const supabase = createClient();
    supabase.from("profiles").select("full_name").single().then(({ data }) => setSaved(data?.full_name ?? ""));
    // If the login ends (log out in another tab, or an expired session), go to the login screen.
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") window.location.assign("/login");
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  return (
    <nav className="nav">
      <Logo />
      <div>
        <Link href="/dashboard">Jobs</Link>
        <Link href="/favorites">Favorites</Link>
        <Link href="/profile">{name || saved || "Profile"}</Link>
        <button type="button" onClick={logOut}>Log out</button>
      </div>
    </nav>
  );
}
