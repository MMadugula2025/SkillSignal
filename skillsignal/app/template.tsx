// Next.js re-creates this on every page change, which replays the fade-in.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page">{children}</div>;
}
