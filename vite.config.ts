import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { execSync } from "node:child_process";

/** The commit this build came from, shown in Settings > Quality checks and in QA reports (QA-01). */
function buildHash(): string {
  const fromVercel = process.env.VERCEL_GIT_COMMIT_SHA;
  if (fromVercel) return fromVercel.slice(0, 7);
  try {
    return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "unknown";
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: { __BUILD__: JSON.stringify(buildHash()), __BUILT_AT__: JSON.stringify(new Date().toISOString()) },
  server: {
    port: 5173,
    // The /api functions run on Vercel, not in the Vite dev server. Locally, send them to the live site,
    // which checks the same Firebase sign-in, so AI preparation works on localhost too.
    proxy: { "/api": { target: "https://livocue.vercel.app", changeOrigin: true } },
  },
});
