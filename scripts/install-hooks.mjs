// Points git at the versioned hooks in .githooks (SETUP-05). Runs from `npm install` ("prepare").
// Does nothing outside a git checkout (for example on Vercel, or in an npm pack).
import { execFileSync } from "node:child_process";

try {
  execFileSync("git", ["rev-parse", "--is-inside-work-tree"], { stdio: "ignore" });
  execFileSync("git", ["config", "core.hooksPath", ".githooks"], { stdio: "ignore" });
  console.log("Git hooks enabled from .githooks");
} catch {
  // Not a git checkout, or git is missing: nothing to do.
}
