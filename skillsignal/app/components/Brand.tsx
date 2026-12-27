import Link from "next/link";
import pkg from "../../package.json";

export function Logo() {
  return (
    <Link href="/" className="logo">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
        <path d="M5 20 13 8l10 8" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="5" cy="20" r="3" /><circle cx="13" cy="8" r="3" /><circle cx="23" cy="16" r="3" />
      </svg>
      skillsignal
    </Link>
  );
}

export function SiteNav() {
  return (
    <nav className="nav">
      <Logo />
      <div>
        <Link href="/how-it-works">How it works</Link>
        <Link href="/login">Log in</Link>
        <Link href="/signup" className="button primary">Create account</Link>
      </div>
    </nav>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <Logo />
      <p>Internship postings from public company job boards. Always confirm details on the original posting.</p>
      <p>v{pkg.version}</p>
    </footer>
  );
}