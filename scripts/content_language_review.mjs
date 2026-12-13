#!/usr/bin/env node

import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { usedReportingSources } from "./content_match_context.mjs";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

function hashJson(value) {
  return createHash("sha256").update(canonicalJson(value)).digest("hex");
}

function splitSentences(text) {
  const normalized = String(text ?? "").replace(/\s+/g, " ").trim();
  if (!normalized) return [];
  const decimalMarker = "\uE000";
  const protectedDecimals = normalized.replace(/(?<=\d)\.(?=\d)/g, decimalMarker);
  return (protectedDecimals.match(/[^.!?…]+(?:[.!?…]+(?=\s|$)|$)/g) ?? [protectedDecimals])
    .map((sentence) => sentence.replaceAll(decimalMarker, ".").trim())
    .filter(Boolean);
}

function appendSentences(entries, location, text) {
  splitSentences(text).forEach((sentence, index) => {
    entries.push({ location: `${location}.sentence.${index}`, text: sentence });
  });
}

function visibleSentenceEntries(editorial, analysisPlan, playerRecaps = [], reportingContext) {
  const entries = [];
  appendSentences(entries, "editorial.headline", editorial?.headline);
  appendSentences(entries, "editorial.dek", editorial?.dek);
  (editorial?.sections ?? []).forEach((section, sectionIndex) => {
    appendSentences(entries, `editorial.sections.${sectionIndex}.heading`, section.heading);
    (section.paragraphs ?? []).forEach((paragraph, paragraphIndex) => {
      appendSentences(entries, `editorial.sections.${sectionIndex}.paragraphs.${paragraphIndex}`, paragraph.text);
    });
  });
  (editorial?.takeaways ?? []).forEach((takeaway, index) => {
    appendSentences(entries, `editorial.takeaways.${index}`, takeaway.text);
  });
  playerRecaps.forEach((recap, index) => {
    if (recap.nameHe) appendSentences(entries, `playerRecaps.${index}.nameHe`, recap.nameHe);
    appendSentences(entries, `playerRecaps.${index}.text`, recap.text);
  });
  appendSentences(entries, "editorial.conclusion", editorial?.conclusion);
  (analysisPlan?.graphics ?? []).forEach((graphic, index) => {
    appendSentences(entries, `analysisPlan.graphics.${index}.titleHe`, graphic.titleHe);
    appendSentences(entries, `analysisPlan.graphics.${index}.subtitleHe`, graphic.subtitleHe);
    if (graphic.type === "drawing") {
      const d = graphic.drawing;
      const prefix = `analysisPlan.graphics.${index}.drawing`;
      appendSentences(entries, prefix+".altHe", d.altHe);
      appendSentences(entries, prefix+".expandHe", d.expandHe);
      d.marks.forEach(([tag,,label],i) => {
        if (tag === "text") appendSentences(entries, prefix+".marks."+i, label);
      });
      d.detailsHe?.forEach((row,i)=>appendSentences(entries, prefix+".detailsHe."+i, row));
    }
    if (graphic.type === "league_lineup") {
      appendSentences(entries, `analysisPlan.graphics.${index}.formation`, graphic.formation);
      graphic.lineup.forEach((row, playerIndex) => {
        for (const field of ["roleHe", "nameHe", "teamHe", "reasonHe"]) {
          appendSentences(entries, `analysisPlan.graphics.${index}.lineup.${playerIndex}.${field}`, row[field]);
        }
      });
    }
  });
  (reportingContext?.presentation === "internal" ? [] : usedReportingSources(editorial, reportingContext)).forEach((source, index) => {
    appendSentences(entries, `reportingSources.${index}.publisher`, source.publisher);
  });
  return entries;
}

function removeNumbers(text) {
  return String(text)
    .replace(/\d+(?:[.,]\d+)?(?:\s*%|\s*xGOT|\s*xG|\s*xA)?/gi, "[מספר]")
    .replace(/(?<![\u0590-\u05FF])[ובכלמ]?(?:אפס|אחת|אחד|שתיים|שניים|שתי|שני|שלוש|שלושה|שלושת|ארבע|ארבעה|ארבעת|חמש|חמישה|חמשת|שש|שישה|ששת|שבע|שבעה|שבעת|שמונה|שמונת|תשע|תשעה|תשעת|עשר|עשרה|עשרת)(?![\u0590-\u05FF])/g, (token) => {
      const prefix = /^[ובכלמ]/u.test(token) ? token[0] : "";
      return `${prefix}[מספר]`;
    })
    .replace(/\[מספר\](?:\s*[–—-]\s*\[מספר\])+/g, "[טווח מספרי]")
    .replace(/\s+/g, " ")
    .trim();
}

function removeNumbersLegacy(text) {
  return String(text)
    .replace(/\d+(?:[.,]\d+)?(?:\s*%|\s*xGOT|\s*xG|\s*xA)?/gi, "[מספר]")
    .replace(/(?<![\u0590-\u05FF])(?:אפס|אחת|אחד|שתיים|שניים|שתי|שני|שלוש|שלושה|שלושת|ארבע|ארבעה|ארבעת|חמש|חמישה|חמשת|שש|שישה|ששת|שבע|שבעה|שבעת|שמונה|שמונת|תשע|תשעה|תשעת|עשר|עשרה|עשרת)(?![\u0590-\u05FF])/g, "[מספר]")
    .replace(/\[מספר\](?:\s*[–—-]\s*\[מספר\])+/g, "[טווח מספרי]")
    .replace(/\s+/g, " ")
    .trim();
}

function numberlessEntries(editorial, analysisPlan, playerRecaps = [], normalizationVersion = "v2") {
  const normalize = normalizationVersion === "v1" ? removeNumbersLegacy : removeNumbers;
  return visibleSentenceEntries(editorial, analysisPlan, playerRecaps).map((entry) => ({
    ...entry,
    text: normalize(entry.text),
  }));
}

function buildReviewPacket(authored) {
  const playerRecaps = Array.isArray(authored.playerRecaps) ? authored.playerRecaps : [];
  const league = authored.kind === "league_analysis";
  const sentences = visibleSentenceEntries(authored.editorial, authored.analysisPlan, playerRecaps, authored.reportingContext);
  if (league) appendSentences(sentences, "aiDisclosure", authored.aiDisclosure);
  // Published match reviews were reviewed with the original normalization. Weekly v2
  // packages opt into prefix-aware Hebrew normalization by carrying playerRecaps.
  const normalizationVersion = league || Array.isArray(authored.playerRecaps) ? "v2" : "v1";
  const drawings = authored.analysisPlan?.graphics?.filter(g => g.type === "drawing");
  // Preserve existing review hashes. For newly authored drawings, keep the city name legible.
  const mask = drawings?.length
    ? text => removeNumbers(text.replaceAll("באר שבע", "\uE002")).replaceAll("\uE002", "באר שבע")
    : removeNumbers;
  const withoutNumbers = league || authored.reportingContext ? sentences.map(entry => ({ ...entry, text: mask(entry.text) })) : numberlessEntries(authored.editorial, authored.analysisPlan, playerRecaps, normalizationVersion);
  const copy = league ? { editorial: authored.editorial, graphics: authored.analysisPlan?.graphics, aiDisclosure: authored.aiDisclosure } : Array.isArray(authored.playerRecaps)
    ? { editorial: authored.editorial, playerRecaps }
    : authored.editorial;
  const originalCopy = authored.reportingContext ? { ...copy, reportingContext: authored.reportingContext } : copy;
  const finalCopy = drawings?.length ? { ...originalCopy, drawings } : originalCopy;
  const draftCopy = Array.isArray(authored.draftPlayerRecaps)
    ? { editorial: authored.draftEditorial, playerRecaps: authored.draftPlayerRecaps }
    : authored.draftEditorial;
  const finalHash = hashJson(finalCopy), numberlessHash = hashJson(withoutNumbers);
  return {
    schemaVersion: authored.schemaVersion,
    ...(authored.analysisPlan?.storyBrief ? {
      storyBriefHash: hashJson(authored.analysisPlan.storyBrief),
      storyContentHash: hashJson({ brief: authored.analysisPlan.storyBrief, finalHash, numberlessHash, graphics: authored.analysisPlan.graphics ?? [] }),
    } : {}),
    draftHash: hashJson(draftCopy),
    finalHash,
    numberlessHash,
    sentences,
    numberlessCopy: withoutNumbers,
  };
}

function readArguments() {
  const args = process.argv.slice(2);
  const index = args.indexOf("--authored");
  return { authoredPath: index >= 0 ? args[index + 1] : null };
}

async function main() {
  const { authoredPath } = readArguments();
  if (!authoredPath) throw new Error("Usage: node scripts/content_language_review.mjs --authored <authored.json>");
  const authored = JSON.parse(await readFile(path.resolve(projectRoot, authoredPath), "utf8"));
  console.log(JSON.stringify(buildReviewPacket(authored), null, 2));
}

export {
  buildReviewPacket,
  hashJson,
  numberlessEntries,
  visibleSentenceEntries,
};

const isMainModule = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMainModule) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
