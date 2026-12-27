import SKILLS from "../../lib/skills.json";

// The job collector reads the same list, so resumes and postings are matched the same way.
export const ALL_SKILLS = SKILLS.map(([name]) => name);

export function findSkills(text: string) {
  return SKILLS.filter(([, pattern, flags]) => new RegExp(pattern, flags === "cs" ? "" : "i").test(text))
    .map(([name]) => name);
}
