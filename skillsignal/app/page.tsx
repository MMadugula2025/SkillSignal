import Link from "next/link";
import { SiteNav } from "./components/Brand";
import SignalNetwork from "./components/SignalNetwork";

export default function Home() {
  return (
    <>
      <SiteNav />
      <header className="hero full">
        <SignalNetwork labels={false} />
        <div className="hero-text">
          <h1><span>Find your signal.</span> <span className="glow">Shape <em>your</em> future.</span></h1>
          <p>Internships for students in any field, gathered from company job boards into one clear list.</p>
          <div className="actions">
            <Link href="/login" className="button primary">Get started →</Link>
            <Link href="/login" className="link">I have an account</Link>
          </div>
        </div>
      </header>
    </>
  );
}
