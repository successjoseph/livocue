// Secrets boundary check (SETUP-05, PRD 13). Run by CI and the pre-commit hook.
//
// 1. Server-only names (GROQ_API_KEY, HF_TOKEN and similar) must never appear in the browser code
//    under src/, and nothing in src/ may read process.env. The browser only sees VITE_ values.
// 2. No tracked file may contain something that looks like a real key or token.
//
// Exits with status 1 and a list of problems when either rule is broken.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const SERVER_ONLY = ["GROQ_API_KEY", "GROQ_BASE_URL", "HF_TOKEN", "FIREBASE_ADMIN", "SERVICE_ACCOUNT"];
const TOKEN_PATTERNS = [
  { name: "Groq key", re: /\bgsk_[A-Za-z0-9]{20,}/ },
  { name: "Hugging Face token", re: /\bhf_[A-Za-z0-9]{30,}/ },
  { name: "OpenAI-style key", re: /\bsk-[A-Za-z0-9_-]{32,}/ },
  { name: "Anthropic key", re: /\bsk-ant-[A-Za-z0-9_-]{20,}/ },
  { name: "GitHub token", re: /\bgh[pousr]_[A-Za-z0-9]{30,}/ },
  { name: "private key", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
];
const SKIP = [/^package-lock\.json$/, /^public\/bible\//, /\.(png|jpe?g|gif|svg|pdf|docx|ico|woff2?)$/i, /^scripts\/check-secrets\.mjs$/];

const files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { encoding: "utf8" })
  .split("\0")
  .filter(Boolean)
  .filter((f) => !SKIP.some((re) => re.test(f)));

const problems = [];
for (const file of files) {
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    continue; // deleted in the working tree
  }
  if (file.startsWith("src/")) {
    for (const name of SERVER_ONLY) if (text.includes(name)) problems.push(`${file}: names the server-only value ${name}. Browser code must not know it.`);
    if (/\bprocess\.env\b/.test(text)) problems.push(`${file}: reads process.env. Browser code reads only import.meta.env.VITE_* values.`);
    const viteSecret = text.match(/VITE_[A-Z_]*(SECRET|TOKEN|PRIVATE|GROQ|HF_)[A-Z_]*/);
    if (viteSecret) problems.push(`${file}: ${viteSecret[0]} would ship a secret to every browser. Keep it server-side without the VITE_ prefix.`);
  }
  for (const { name, re } of TOKEN_PATTERNS) if (re.test(text)) problems.push(`${file}: contains what looks like a ${name}.`);
}

if (problems.length) {
  console.error(`Secrets check failed:\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
console.log(`Secrets check passed (${files.length} files).`);
