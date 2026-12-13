import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

const project = fileURLToPath(new URL("../", import.meta.url));
const entry = path.join(project, "scripts/ContentPreviewPage.tsx");

// The browser needs the article and its graphics, not the private editorial workbench.
function readerData(article) {
  const {
    evidence, authorship, generation, editorialReview, qualityReview, approval,
    analysisPlan, snapshot, reportingContext, insightCandidates, historicalAuditContext,
    mechanismContext, gameStateContext, spatialProfile, unitMatchups, matchContext, factCheck, ...story
  } = article;
  // A saved match preview also works without the external crest CDN.
  if (article.kind === "match_review") {
    story.teams = Object.fromEntries(Object.entries(article.teams).map(([side, team]) => [side, { ...team, logoUrl: null }]));
    const { headline, dek, conclusion, sections, takeaways } = article.editorial;
    const textOnly = ({text}) => ({text});
    story.playerRecaps = article.playerRecaps?.map(({ playerId, nameHe, text }) => ({ playerId, nameHe, text }));
    story.editorial = { headline, dek, conclusion, takeaways: takeaways.map(textOnly),
      sections: sections.map(({ heading, insightIds, paragraphs }) => ({ heading, insightIds, paragraphs: paragraphs.map(textOnly) })) };
    if (!analysisPlan.graphics.some(g => g.type === "tactical_heatmap")) delete story.heatmaps;
    if (!analysisPlan.graphics.some(g => g.type === "team_history")) delete story.historicalContext;
  }
  return {
    ...story,
    factCheck: { ...factCheck, checks: factCheck.checks.map(check =>
      reportingContext?.presentation === "internal" && ["editorial-review", "quality-review", "historical-audit"].includes(check.id)
        ? { ...check, detail: "" } : check) },
    evidence: (evidence ?? []).filter(item => item.id.startsWith("graphic.")),
    analysisPlan: { graphics: article.kind === "match_review"
      ? analysisPlan.graphics.map(({ evidenceIds, ...spec }) => spec) : analysisPlan.graphics },
    snapshot: snapshot && { format: snapshot.format, pending: snapshot.pending },
    reportingContext: reportingContext && { presentation: reportingContext.presentation },
  };
}

export async function exportContentPreview(article, destination) {
  const workbench = path.join(project, ".content-workbench");
  await mkdir(workbench, { recursive: true });
  const temporary = await mkdtemp(path.join(workbench, "render-preview-"));
  const config = {
    root: project, configFile: false, envDir: false, publicDir: false, logLevel: "error",
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    plugins: [{
      name: "single-draft",
      enforce: "pre",
      resolveId(id) {
        if (id === "../content/articles") return "\0empty-archive";
      },
      load(id) {
        if (id === "\0empty-archive") return "export const articles = [];";
      },
    }],
  };
  try {
    await build({ ...config, build: { ssr: entry, outDir: temporary, rollupOptions: { output: { entryFileNames: "server.mjs" } } } });
    const { ContentPreviewPage } = await import(pathToFileURL(path.join(temporary, "server.mjs")));
    const preview = readerData(article);
    const markup = renderToString(createElement(ContentPreviewPage, { article: preview }));
    const clientEntry = path.join(temporary, "client.mjs");
    await writeFile(clientEntry, `
      import { createElement } from "react";
      import { hydrateRoot } from "react-dom/client";
      import { ContentPreviewPage } from ${JSON.stringify(entry)};
      const article = JSON.parse(document.getElementById("preview-article").textContent);
      hydrateRoot(document.getElementById("root"), createElement(ContentPreviewPage, { article }));
    `);
    const bundle = await build({ ...config, build: {
      write: false, lib: { entry: clientEntry, name: "KadurdataPreview", formats: ["iife"] },
    } });
    const client = [bundle].flat().flatMap(output => output.output).find(chunk => chunk.type === "chunk" && chunk.isEntry).code;
    const css = await readFile(path.join(project, "src/styles.css"), "utf8");
    const title = article.editorial.headline.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    const html = `<!doctype html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer"><title>${title} | כדורדאטה</title><style>${css}</style></head>
<body><div id="root">${markup}</div><script type="application/json" id="preview-article">${JSON.stringify(preview).replaceAll("<", "\\u003c")}</script>
<script>${client.replace(/<\/script/gi, "<\\/script")}</script></body></html>\n`;
    // A failed build leaves an earlier preview usable.
    const staged = path.join(temporary, "article.html");
    await writeFile(staged, html);
    await mkdir(path.dirname(destination), { recursive: true });
    await rename(staged, destination);
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}
