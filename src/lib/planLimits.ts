import { CONFIG } from "./config.ts";

/** File types the document reader accepts (DOC-01). */
export const ACCEPT = [".pdf", ".docx", ".doc", ".txt", ".md"];

export const ext = (name: string) => name.slice(name.lastIndexOf(".")).toLowerCase();
const mb = (n: number) => (n / (1024 * 1024)).toFixed(1);

/**
 * Checks new files against the plan (SETUP-04, FR-010, ADR 0010): supported type, size per file and
 * files per presentation. Returns the files that fit and one plain sentence per problem.
 */
export function screenFiles<F extends { name: string; size: number }>(incoming: F[], alreadyAdded: number, plan = CONFIG.plan): { accepted: F[]; problems: string[] } {
  const room = plan.maxFiles - alreadyAdded;
  const problems: string[] = [];
  const accepted: F[] = [];
  for (const f of incoming) {
    if (!ACCEPT.includes(ext(f.name))) problems.push(`${f.name} is not a supported file. Use PDF, Word or text.`);
    else if (f.size > plan.maxFileMb * 1024 * 1024) problems.push(`${f.name} is ${mb(f.size)} MB. The ${plan.name} plan allows ${plan.maxFileMb} MB per file.`);
    else if (accepted.length >= room) problems.push(`Only ${plan.maxFiles} files fit in one presentation.`);
    else accepted.push(f);
  }
  return { accepted, problems: [...new Set(problems)] };
}
