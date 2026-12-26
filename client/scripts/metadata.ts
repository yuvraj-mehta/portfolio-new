import type { Plugin, ResolvedConfig } from "vite";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { paths, metadata } from "../src/data/metadata";

const escape = (value: string) =>
  value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");

export function staticPreviews(origin: string): Plugin {
  let config: ResolvedConfig;
  return {
    name: "portfolio-previews",
    apply: "build",
    configResolved(resolved) {
      config = resolved;
    },
    closeBundle() {
      const dir = resolve(config.root, config.build.outDir);
      const shell = readFileSync(resolve(dir, "index.html"), "utf8");
      const sitemap = [];
      for (const path of paths) {
        const { title, fields, url, schema } = metadata(path, origin);
        const preview = path.startsWith("/projects/") ? new URL(fields["og:image"]).pathname : "";
        const head = [
          ...(preview && preview !== "/art/planet.webp" ? [`<link rel="preload" as="image" href="${escape(preview)}" fetchpriority="high" />`] : []),
          '<link rel="preload" as="image" href="/art/terrain-mobile.webp" media="(max-width:740px)" />',
          ...(path === "/" ? ['<link rel="preload" as="image" href="/art/planet-mobile.webp" media="(max-width:740px)" fetchpriority="high" />'] : []),
          `<title>${escape(title)}</title>`,
          `<link rel="canonical" href="${escape(url)}" />`,
          ...Object.entries(fields).map(
            ([key, value]) =>
              `<meta ${key.startsWith("og:") ? "property" : "name"}="${key}" content="${escape(value)}" />`,
          ),
          `<script type="application/ld+json">${schema}</script>`,
        ].join("\n    ");
        const file = resolve(dir, path === "/" ? "index.html" : path.slice(1) + ".html");
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(
          file,
          shell.replace(/<title>.*?<\/title>/, () => head),
        );
        sitemap.push(`  <url><loc>${escape(url)}</loc></url>`);
      }
      writeFileSync(
        resolve(dir, "sitemap.xml"),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.join("\n")}\n</urlset>\n`,
      );
      writeFileSync(
        resolve(dir, "robots.txt"),
        "User-agent: *\nAllow: /\nSitemap: " + origin + "/sitemap.xml\n",
      );
    },
  };
}
