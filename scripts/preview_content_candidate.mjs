#!/usr/bin/env node

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { assertLeagueData, assertLeagueCopy } from "./content_league_analysis.mjs";
import { assertStoredStoryGate } from "./content_story_gate.mjs";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const reviewDirectory = path.join(projectRoot, "src", "content", "review");

function readArguments() {
  const args = process.argv.slice(2);
  const candidatePaths = [];
  let port = 4174;
  let htmlOut;
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === "--candidate" && args[index + 1]) {
      candidatePaths.push(args[index + 1]);
      index += 1;
    } else if (args[index] === "--port" && args[index + 1]) {
      port = Number(args[index + 1]);
      index += 1;
    } else if (args[index] === "--html-out" && args[index + 1]) {
      htmlOut = args[++index];
    }
  }
  return { candidatePaths, port, htmlOut };
}

function validateCandidate(article, candidatePath) {
  assertStoredStoryGate(article);
  if (article.kind === "league_analysis") { assertLeagueData(article); assertLeagueCopy(article, article); }
  if (article.status !== "draft" || article.approval?.status !== "pending") {
    throw new Error(`${candidatePath} is not a pending draft candidate.`);
  }
  if (article.generation?.mode !== "codex_skill_candidate") {
    throw new Error(`${candidatePath} was not finalized by the Codex skill candidate pipeline.`);
  }
  if (!article.slug || article.language !== "he") {
    throw new Error(`${candidatePath} is missing a Hebrew article slug or language marker.`);
  }
}

export async function stageCandidates(candidatePaths, directory = reviewDirectory) {
  const candidates = [];
  for (const relativeCandidatePath of candidatePaths) {
    const candidatePath = path.resolve(projectRoot, relativeCandidatePath);
    const article = JSON.parse(await readFile(candidatePath, "utf8"));
    validateCandidate(article, candidatePath);
    candidates.push({ article, candidatePath });
  }
  // Staging another article must leave unrelated previews intact.
  await mkdir(directory, { recursive: true });
  const staged = [];
  for (const { article, candidatePath } of candidates) {
    const stagedPath = path.join(directory, `${article.slug}.json`);
    await writeFile(stagedPath, `${JSON.stringify(article, null, 2)}\n`, "utf8");
    staged.push({ candidatePath, stagedPath, slug: article.slug, headline: article.editorial.headline });
  }
  return staged;
}

async function main() {
  const args = readArguments();
  if (!args.candidatePaths.length || !Number.isInteger(args.port) || args.port < 1024 || args.port > 65535) {
    throw new Error("Usage: node scripts/preview_content_candidate.mjs --candidate <candidate.json> [--candidate <candidate.json> ...] [--port <1024-65535>] [--html-out <article.html>]");
  }
  if (args.htmlOut) {
    if (args.candidatePaths.length !== 1 || !args.htmlOut.endsWith(".html")) throw new Error("--html-out requires one candidate and an .html destination.");
    const candidatePath = path.resolve(projectRoot, args.candidatePaths[0]);
    const article = JSON.parse(await readFile(candidatePath, "utf8"));
    validateCandidate(article, candidatePath);
    const { exportContentPreview } = await import("./export_content_preview.mjs");
    await exportContentPreview(article, path.resolve(args.htmlOut));
    console.log(path.resolve(args.htmlOut));
    return;
  }
  const staged = await stageCandidates(args.candidatePaths);
  const { createServer } = await import("vite");
  const server = await createServer({ root: projectRoot, server: { host: "127.0.0.1", port: args.port, strictPort: true } });
  try {
    await server.listen();
  } catch (error) {
    await server.close();
    if (!["EPERM", "EACCES", "EADDRINUSE"].includes(error.code) && !error.message.includes("already in use")) throw error;
    const { exportContentPreview } = await import("./export_content_preview.mjs");
    for (const { candidatePath, stagedPath, slug } of staged) {
      const output = path.join(path.dirname(candidatePath), `${slug}.html`);
      await exportContentPreview(JSON.parse(await readFile(stagedPath, "utf8")), output);
      console.log(`Preview server unavailable. Open in a browser: ${output}`);
    }
    return;
  }
  const target = staged.length === 1 ? encodeURIComponent(staged[0].slug) : "all";
  const url = `http://127.0.0.1:${args.port}/?lang=he&review=${target}#blog`;
  console.log(JSON.stringify({
    url,
    mode: "production-components-local-review",
    candidates: staged,
  }, null, 2));

  process.once("SIGINT", () => { void server.close(); });
  process.once("SIGTERM", () => { void server.close(); });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
