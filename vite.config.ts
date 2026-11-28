import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

function siteUrlPlugin(siteUrl: string): Plugin {
  return {
    name: "require-site-url",
    transformIndexHtml(html) {
      return html.replaceAll("__SITE_URL__", siteUrl);
    },
  };
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const rawSiteUrl = (env.VITE_SITE_URL ?? process.env.VITE_SITE_URL ?? "")
    .trim()
    .replace(/\/+$/, "");

  if (command === "build") {
    if (!rawSiteUrl || !/^https:\/\/[^/\s]+/i.test(rawSiteUrl)) {
      throw new Error(
        "VITE_SITE_URL is required for production builds and must be an absolute https:// URL (e.g. https://mombatti-wedding.pages.dev).",
      );
    }
  }

  const siteUrl = rawSiteUrl || "http://localhost:5173";

  return {
    plugins: [react(), tailwindcss(), siteUrlPlugin(siteUrl)],
    build: {
      outDir: "dist",
      sourcemap: false,
    },
  };
});
