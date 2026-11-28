import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

function siteUrlAndPreloadPlugin(siteUrl: string): Plugin {
  return {
    name: "require-site-url-and-preload",
    transformIndexHtml(html) {
      return html.replaceAll("__SITE_URL__", siteUrl);
    },
    generateBundle(_options, bundle) {
      const htmlAsset = bundle["index.html"];
      if (!htmlAsset || htmlAsset.type !== "asset" || typeof htmlAsset.source !== "string") {
        return;
      }

      const preloadTags: string[] = [];
      for (const fileName of Object.keys(bundle)) {
        if (/^assets\/cover-cartouche-sm-.*\.webp$/.test(fileName)) {
          preloadTags.push(
            `<link rel="preload" as="image" href="/${fileName}" fetchpriority="high" />`,
          );
        } else if (
          /^assets\/(cinzel-latin-500-normal|cormorant-garamond-latin-600-italic)-.*\.woff2$/.test(
            fileName,
          )
        ) {
          preloadTags.push(
            `<link rel="preload" as="font" type="font/woff2" href="/${fileName}" crossorigin />`,
          );
        }
      }

      if (preloadTags.length > 0) {
        htmlAsset.source = htmlAsset.source.replace(
          "</head>",
          `    ${preloadTags.join("\n    ")}\n  </head>`,
        );
      }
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
    plugins: [react(), tailwindcss(), siteUrlAndPreloadPlugin(siteUrl)],
    build: {
      outDir: "dist",
      sourcemap: false,
    },
  };
});
