#!/usr/bin/env node

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import {
  EDITORIAL_REVIEW_MODE,
  PIPELINE_VERSION,
  QUALITY_REVIEW_MODE,
  buildArticleTags,
  buildChecks,
  claimEntries,
} from "./generate_content_article.mjs";
import { buildReviewPacket, visibleSentenceEntries } from "./content_language_review.mjs";
import { postprocessVisibleCopy } from "./postprocess_content_article.mjs";
import { matchPlayerRecapEvidence, validateMatchPlayerRecaps } from "./content_match_player_recaps.mjs";
import { assertStoryGate, checkAuthoringSettings, STORY_GATE_VERSION } from "./content_story_gate.mjs";
import { checkDrawings } from "./content_drawings.mjs";
import { reportingEvidence, withMatchContextEvidence } from "./content_match_context.mjs";
import { identifiedShots, matchGraphicEvidence } from "./content_match_graphics.mjs";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const generatedDirectory = path.join(projectRoot, "src", "content", "generated");

function readArguments() {
  const args = process.argv.slice(2);
  const valueAfter = (flag) => {
    const index = args.indexOf(flag);
    return index >= 0 ? args[index + 1] : null;
  };
  return {
    sourcePath: valueAfter("--source"),
    authoredPath: valueAfter("--authored"),
    outputPath: valueAfter("--output"),
    dryRun: args.includes("--dry-run"),
  };
}

function requireCompleteReview(review, label) {
  if (!review || review.status !== "passed") throw new Error(`${label} has not passed.`);
  if (!review.checks || !Object.values(review.checks).every(Boolean)) {
    throw new Error(`${label} contains an unchecked or failed criterion.`);
  }
}

function rejectScaffoldText(authored) {
  const text = JSON.stringify(authored);
  for (const marker of [
    "להחליף",
    "טרם בוצעה",
    "configured-codex-model",
    "analyst-agent-id",
    "writer-agent-id",
    "editor-agent-id",
    "reviewer-agent-id",
    "pending-draft-hash",
    "pending-final-hash",
    "pending-numberless-hash",
  ]) {
    if (text.includes(marker)) throw new Error(`Authored package still contains scaffold text: ${marker}`);
  }
}

function requirePostprocessedCopy(authored) {
  const processed = postprocessVisibleCopy(authored);
  if (
    JSON.stringify(processed.editorial) !== JSON.stringify(authored.editorial)
    || JSON.stringify(processed.playerRecaps) !== JSON.stringify(authored.playerRecaps)
    || JSON.stringify(processed.analysisPlan?.graphics ?? []) !== JSON.stringify(authored.analysisPlan?.graphics ?? [])
  ) {
    throw new Error("Visible article copy has not passed content:postprocess; em dashes must be replaced before editorial and blind review.");
  }
  const visibleCopy = visibleSentenceEntries(authored.editorial, authored.analysisPlan, authored.playerRecaps, authored.reportingContext)
    .map((entry) => entry.text)
    .join("\n");
  for (const [pattern, guidance] of [
    [/(?:מפת|מפות) הפעילות/u, "Use 'מפת חום' in graphics or describe the player's position 'על המגרש' in prose."],
    [/שוו (?:יחד|ביחד)/u, "Use a complete Hebrew predicate for a combined value."],
    [/(?:קיבל|קיבלה|קיבלו)[^.!?\n]{0,40}סיומים/u, "Players receive chances or opportunities; finishing is the action they perform."],
  ]) {
    if (pattern.test(visibleCopy)) throw new Error(`Visible article copy contains an editorially rejected phrase. ${guidance}`);
  }
  for (const graphic of authored.analysisPlan?.graphics ?? []) {
    if (/\d/u.test(`${graphic.titleHe ?? ""} ${graphic.subtitleHe ?? ""}`)) {
      throw new Error(`Graphic ${graphic.type ?? "unknown"} title or subtitle contains a number; rendered values must come from the component data.`);
    }
  }
}

const EDIT_CATEGORIES = new Set([
  "translationese",
  "abstract_language",
  "football_register",
  "clarity",
  "rhythm",
  "numeric_overload",
  "cohesion",
]);

function requireString(value, label) {
  if (typeof value !== "string" || !value.trim()) throw new Error(`${label} must be a non-empty string.`);
}

function requireSentenceCoverage(reviews, expected, label) {
  if (!Array.isArray(reviews) || reviews.length !== expected.length) {
    throw new Error(`${label} must cover all ${expected.length} visible sentences exactly once.`);
  }
  const byLocation = new Map();
  for (const review of reviews) {
    requireString(review.location, `${label} location`);
    if (byLocation.has(review.location)) throw new Error(`${label} contains a duplicate location: ${review.location}`);
    byLocation.set(review.location, review);
  }
  for (const entry of expected) {
    const review = byLocation.get(entry.location);
    if (!review || review.text !== entry.text) throw new Error(`${label} does not match final copy at ${entry.location}.`);
    if (review.verdict !== "passed") throw new Error(`${label} rejected the sentence at ${entry.location}.`);
    requireString(review.noteHe, `${label} note at ${entry.location}`);
  }
}

function requireLanguageReviewArtifacts(authored) {
  const authorship = authored.authorship;
  if (!authorship) throw new Error("Authorship metadata is missing.");
  const roleIds = [
    authorship.analystAgentId,
    authorship.writerAgentId,
    authorship.editorAgentId,
    authorship.reviewerAgentId,
  ];
  roleIds.forEach((id, index) => requireString(id, `Authorship role ${index + 1}`));
  if (new Set(roleIds).size !== roleIds.length) {
    throw new Error("Analyst, writer, Hebrew editor, and blind reviewer must use distinct agent IDs.");
  }
  if (!authored.draftEditorial) throw new Error("The writer's draftEditorial artifact is missing.");

  const packet = buildReviewPacket(authored);
  const editorialReview = authored.editorialReview;
  const qualityReview = authored.qualityReview;
  if (editorialReview.writerAgentId !== authorship.writerAgentId || editorialReview.editorAgentId !== authorship.editorAgentId) {
    throw new Error("Editorial review role IDs do not match authorship metadata.");
  }
  if (qualityReview.reviewerAgentId !== authorship.reviewerAgentId) {
    throw new Error("Quality review role ID does not match authorship metadata.");
  }
  if (editorialReview.draftHash !== packet.draftHash || editorialReview.finalHash !== packet.finalHash) {
    throw new Error("Editorial review hashes do not match the exact draft and final copy.");
  }
  if (packet.draftHash === packet.finalHash) throw new Error("The Hebrew editor did not change the writer's draft.");
  if (qualityReview.reviewedHash !== packet.finalHash || qualityReview.numberlessHash !== packet.numberlessHash) {
    throw new Error("Blind-review hashes do not match the exact final and numberless copy.");
  }

  if (!Array.isArray(editorialReview.changes) || editorialReview.changes.length < 3) {
    throw new Error("Hebrew editorial review must record at least three concrete changes.");
  }
  const draftCopy = JSON.stringify({ editorial: authored.draftEditorial, playerRecaps: authored.draftPlayerRecaps });
  const finalCopy = JSON.stringify({ editorial: authored.editorial, playerRecaps: authored.playerRecaps });
  for (const [index, change] of editorialReview.changes.entries()) {
    requireString(change.location, `Editorial change ${index + 1} location`);
    requireString(change.original, `Editorial change ${index + 1} original`);
    requireString(change.revised, `Editorial change ${index + 1} revision`);
    requireString(change.reasonHe, `Editorial change ${index + 1} reason`);
    if (change.original === change.revised) throw new Error(`Editorial change ${index + 1} did not alter the text.`);
    if (!draftCopy.includes(change.original) || !finalCopy.includes(change.revised)) {
      throw new Error(`Editorial change ${index + 1} is not grounded in the stored draft and final copy.`);
    }
    if (!EDIT_CATEGORIES.has(change.category)) throw new Error(`Editorial change ${index + 1} uses an unsupported category.`);
  }

  requireSentenceCoverage(editorialReview.sentenceReviews, packet.sentences, "Hebrew editorial review");
  requireSentenceCoverage(qualityReview.sentenceReviews, packet.sentences, "Blind Hebrew review");
  const numberlessReview = qualityReview.numberlessReview;
  if (
    numberlessReview?.status !== "passed"
    || numberlessReview.articleStillCoherent !== true
    || !Array.isArray(numberlessReview.issues)
    || numberlessReview.issues.length > 0
  ) {
    throw new Error("The article did not pass the blind numberless-story review.");
  }
  requireString(numberlessReview.summaryHe, "Numberless-story review summary");
  if (numberlessReview.summaryHe.length < 30 || !/[\u0590-\u05FF]/.test(numberlessReview.summaryHe)) {
    throw new Error("Numberless-story review summary must contain a substantive Hebrew explanation.");
  }
  return packet;
}

async function main() {
  const args = readArguments();
  if (!args.sourcePath || !args.authoredPath) {
    throw new Error("Usage: node scripts/finalize_content_article.mjs --source <source.json> --authored <authored.json> [--output <candidate.json>] [--dry-run]");
  }

  const sourcePath = path.resolve(projectRoot, args.sourcePath);
  const authoredPath = path.resolve(projectRoot, args.authoredPath);
  const source = JSON.parse(await readFile(sourcePath, "utf8"));
  const authored = JSON.parse(await readFile(authoredPath, "utf8"));
  if (source.generation?.mode !== "codex_skill_workbench" || source.generation?.pipelineVersion !== PIPELINE_VERSION) {
    throw new Error("Source package was not prepared by the current Codex skill workbench.");
  }
  if (authored.schemaVersion !== 2) throw new Error("Authored package has an unsupported schemaVersion.");
  if (authored.source && path.resolve(path.dirname(authoredPath), authored.source) !== sourcePath) {
    throw new Error("Authored package points to a different source file.");
  }
  rejectScaffoldText(authored);
  checkAuthoringSettings(source, authored);
  if (!authored.analysisPlan || !authored.editorial) throw new Error("Authored package must include analysisPlan and editorial.");
  const evidence = [...withMatchContextEvidence(source.evidence, source.matchContext), ...reportingEvidence(authored.reportingContext), ...(authored.playerRecaps ? matchPlayerRecapEvidence(source.players) : []),
    ...matchGraphicEvidence(source, authored.analysisPlan.graphics, authored.editorial)];
  checkDrawings(source, authored);
  assertStoryGate(authored, evidence, { contextRequired: true, internalReportingRequired: true });
  requirePostprocessedCopy(authored);
  requireCompleteReview(authored.editorialReview, "Editorial review");
  requireCompleteReview(authored.qualityReview, "Quality review");
  if (authored.qualityReview.issues?.length) throw new Error("Quality review still contains unresolved issues.");
  requireLanguageReviewArtifacts(authored);

  const recapFailures = validateMatchPlayerRecaps(source.players, authored.playerRecaps);
  if (recapFailures.length) throw new Error(`Player recaps rejected:\n${recapFailures.join("\n")}`);
  const evidenceIds = new Set(evidence.map((item) => item.id));
  for (const recap of authored.playerRecaps ?? []) {
    if (recap.evidenceIds.some((id) => !evidenceIds.has(id))) throw new Error(`Unknown player recap evidence: ${recap.playerId}`);
  }

  const model = authored.model || "codex-scheduled-task";
  const editorialReview = {
    ...authored.editorialReview,
    mode: EDITORIAL_REVIEW_MODE,
    model,
  };
  const qualityReview = {
    ...authored.qualityReview,
    mode: QUALITY_REVIEW_MODE,
    model,
  };
  const tags = buildArticleTags(source.teams.home, source.teams.away, source.players, authored.editorial, authored.playerRecaps);
  const rawMatch = source._workbench?.rawMatch;
  const rawShots = source._workbench?.rawShots;
  if (!rawMatch || !Array.isArray(rawShots)) throw new Error("Source package is missing deterministic workbench inputs.");

  const checks = buildChecks(
    rawMatch,
    source.teams.home,
    source.teams.away,
    source.players,
    rawShots,
    evidence,
    authored.editorial,
    editorialReview,
    qualityReview,
    source.flowWindows,
    source.timelineEvents,
    source.spatialProfile,
    source.historicalContext,
    tags,
    true,
    authored.analysisPlan,
    source.insightCandidates,
    source.gameStateContext,
    source.mechanismContext,
    authored.playerRecaps,
  );
  if (authored.playerRecaps) checks.push({
    id: "match-player-recaps",
    label: "כל השחקנים ששיחקו מופיעים עם משפט מבוסס נתונים",
    status: "passed",
    detail: `${authored.playerRecaps.length} שחקנים; הציונים מוצגים ישירות מנתוני הספק`,
  });
  checks.push({ id: "story-contract", label: "שאלה, הסבר ומשמעות", status: "passed", detail: "הסיפור נבחן לפני הכתיבה ובקריאה עצמאית" });
  const failedChecks = checks.filter((check) => check.status === "failed");
  if (failedChecks.length) {
    throw new Error(`Article rejected by deterministic finalization:\n${failedChecks.map((check) => `- ${check.label}: ${check.detail}`).join("\n")}`);
  }

  const finalizedAt = new Date().toISOString();
  const { _workbench, ...publishableSource } = source;
  const article = {
    ...publishableSource,
    shots: identifiedShots(source),
    status: "draft",
    publishedAt: null,
    finalizedAt,
    generation: {
      mode: "codex_skill_candidate",
      analystModel: model,
      writerModel: model,
      model,
      editorModel: model,
      qualityModel: model,
      ...(authored.reasoningEffort ? { reasoningEffort: authored.reasoningEffort } : {}),
      pipelineVersion: PIPELINE_VERSION,
      storyGateVersion: STORY_GATE_VERSION,
      matchContextVersion: 2,
    },
    authorship: authored.authorship,
    tags,
    analysisPlan: authored.analysisPlan,
    editorialReview,
    qualityReview,
    editorial: authored.editorial,
    ...(authored.reportingContext ? { reportingContext: authored.reportingContext } : {}),
    ...(authored.playerRecaps ? { playerRecaps: authored.playerRecaps } : {}),
    evidence,
    approval: {
      status: "pending",
      approvedAt: null,
      note: null,
    },
    factCheck: {
      status: "passed",
      checkedAt: finalizedAt,
      checks,
      evidenceCount: evidence.length,
      claimCount: claimEntries(authored.editorial).length + (authored.playerRecaps?.length ?? 0),
      sourceViews: source.factCheck.sourceViews,
    },
  };
  const outputPath = args.outputPath
    ? path.resolve(projectRoot, args.outputPath)
    : path.join(path.dirname(sourcePath), "candidate.json");
  if (outputPath === generatedDirectory || outputPath.startsWith(`${generatedDirectory}${path.sep}`)) {
    throw new Error("Finalization cannot write to the public blog. Write a candidate, then use content:publish after explicit user approval.");
  }
  if (!args.dryRun) {
    await mkdir(path.dirname(outputPath), { recursive: true });
    await writeFile(outputPath, `${JSON.stringify(article, null, 2)}\n`, "utf8");
  }
  console.log(JSON.stringify({ candidatePath: outputPath, slug: source.slug, checks: checks.length, approval: "pending", dryRun: args.dryRun }, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
