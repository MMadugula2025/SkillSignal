"use client";

import { useEffect, useState } from "react";
import { createClient } from "../../lib/supabase/client";
import type { Job } from "./JobRow";

// The signed-in user's favorited jobs. Database rules keep each user's list private.
export default function useFavorites() {
  const [favorites, setFavorites] = useState<Job[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    createClient().from("favorites")
      .select("id:job_id, company, title, location, url, posted")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setError("Could not load your favorites. Refresh to try again.");
        else setFavorites(data as Job[]);
      });
  }, []);

  const liked = new Set(favorites?.map((f) => f.id));

  async function toggle(job: Job) {
    if (!favorites) return;
    const remove = liked.has(job.id);
    // Change the heart at once, and change it back if saving fails.
    setFavorites((list) => remove ? list!.filter((f) => f.id !== job.id) : [job, ...list!]);
    const table = createClient().from("favorites");
    const { error } = remove
      ? await table.delete().eq("job_id", job.id)
      : await table.insert({
          job_id: job.id, company: job.company, title: job.title,
          location: job.location, url: job.url, posted: job.posted || null,
        });
    setError(error ? "That could not be saved. Check your connection." : "");
    if (error) setFavorites((list) => remove ? [job, ...list!] : list!.filter((f) => f.id !== job.id));
  }

  return { favorites, liked, toggle, error };
}
