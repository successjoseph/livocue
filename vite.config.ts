import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // The /api functions run on Vercel, not in the Vite dev server. Locally, send them to the live site,
    // which checks the same Firebase sign-in, so AI preparation works on localhost too.
    proxy: { "/api": { target: "https://livocue.vercel.app", changeOrigin: true } },
  },
});
