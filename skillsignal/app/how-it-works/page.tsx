import { readFile } from "node:fs/promises";
import path from "node:path";
import { summarize } from "./stats";
import HowItWorks from "./view";

export const dynamic = "force-dynamic"; // count again on each visit

export default async function Page() {
  let stats = null;
  try {
    stats = summarize(JSON.parse(await readFile(path.join(process.cwd(), "public", "jobs.json"), "utf8")));
  } catch {
    // No job file yet, so the numbers section is left out.
  }
  return <HowItWorks stats={stats} />;
}
