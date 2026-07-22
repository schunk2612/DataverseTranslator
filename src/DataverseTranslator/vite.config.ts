import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";

/**
 * Fixes the built index.html for PPTB compatibility: removes `type="module"`/`crossorigin` (not
 * needed for IIFE output and unsupported for `file://` URLs) and moves script tags to the end of
 * the body so the DOM exists before the IIFE bundle executes.
 */
function fixHtmlForPPTB(): Plugin {
  return {
    name: "fix-html-for-pptb",
    enforce: "post",
    transformIndexHtml(html) {
      html = html.replace(/\s*type="module"/g, "");
      html = html.replace(/\s*crossorigin/g, "");
      html = html.replace(/\s+>/g, ">");

      const scriptRegex = /(<script[^>]*src="[^"]*"[^>]*><\/script>)/g;
      const scripts: string[] = [];
      html = html.replace(scriptRegex, (match) => {
        scripts.push(match);
        return "";
      });

      if (scripts.length > 0) {
        const scriptsHtml = "\n  " + scripts.join("\n  ");
        html = html.replace("</body>", scriptsHtml + "\n</body>");
      }

      return html;
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), fixHtmlForPPTB()],
  base: "./",
  build: {
    outDir: "dist",
    assetsDir: "assets",
    rollupOptions: {
      output: {
        // IIFE format avoids ES module loading issues when PPTB loads the tool via file:// / srcdoc.
        format: "iife",
        inlineDynamicImports: true,
        manualChunks: undefined,
      },
    },
  },
});
