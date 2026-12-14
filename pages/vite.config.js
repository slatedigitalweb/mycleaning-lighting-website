// Static build of the site for GitHub Pages. It reuses the page code in ../app/src,
// so there is one copy of the design. The quote designer emails designs as attachments
// (VITE_STATIC_SITE=1) because GitHub Pages has no server for uploads.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const here = fileURLToPath(new URL(".", import.meta.url));
// "/" for a custom domain, "/<repo>/" for the github.io project address.
const base = process.env.SITE_BASE || "/";

/** Prefix the site's absolute paths (/media, /about, /) with the Pages base path. */
function basePaths() {
  if (base === "/") return null;
  return {
    name: "base-paths",
    enforce: "pre",
    transform(code, id) {
      if (!/\.(tsx?|css)$/.test(id.split("?")[0])) return null;
      let out = code
        .replace(/(["'`(])\/media\//g, `$1${base}media/`)
        .replace(/(["'`])\/about(["'`#])/g, `$1${base}about/$2`)
        .replace(/href="\/"/g, `href="${base}"`)
        .replace(/href=\{?"\/#/g, (m) => m.replace("/#", `${base}#`));
      return out === code ? null : { code: out, map: null };
    },
  };
}

export default defineConfig({
  base,
  root: here,
  publicDir: resolve(here, "../app/public"),
  plugins: [basePaths(), react()].filter(Boolean),
  define: { "import.meta.env.VITE_STATIC_SITE": JSON.stringify("1") },
  resolve: {
    dedupe: ["react", "react-dom"],
    alias: {
      "@tanstack/react-router": resolve(here, "src/router-shim.ts"),
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(here, "index.html"),
        about: resolve(here, "about/index.html"),
      },
    },
  },
});
