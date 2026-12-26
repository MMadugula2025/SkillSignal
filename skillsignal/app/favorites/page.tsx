"use client";

import Link from "next/link";
import AppNav from "../components/AppNav";
import { Footer } from "../components/Brand";
import JobRow from "../components/JobRow";
import useFavorites from "../components/useFavorites";

export default function Favorites() {
  const { favorites, liked, toggle, error } = useFavorites();
  return (
    <>
      <AppNav />
      <main className="dashboard">
        <h1>Your <em>favorite</em> jobs</h1>
        {error && <p role="alert" className="error">{error}</p>}
        {!favorites && !error && <div className="skeleton" role="status" aria-label="Loading favorites"><div /><div /></div>}
        {favorites?.length === 0 && (
          <div className="empty">
            <p>No favorites yet. Press the heart on a job to keep it here.</p>
            <Link href="/dashboard" className="button primary">Browse jobs →</Link>
          </div>
        )}
        {favorites && favorites.length > 0 && (
          <>
            <p className="meta">{favorites.length} saved. A posting may have closed since you saved it.</p>
            <ul className="jobs">
              {favorites.map((job) => (
                <JobRow key={job.id} job={job} liked={liked.has(job.id)} onToggle={() => toggle(job)} />
              ))}
            </ul>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
